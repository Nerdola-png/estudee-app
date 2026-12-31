-- Caderno de erros. Roda dentro de um bloco que sempre termina em erro, para desfazer tudo.
-- Sucesso: a mensagem final é "OK: caderno de erros".
do $t$
declare
  u uuid; s uuid; r uuid; q record; j jsonb; antes integer; n integer; errada uuid;
begin
  select user_id into u from public.administradores limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true);

  update public.assinaturas set status = 'cancelada' where user_id = u and status = 'ativa';
  antes := (public.obter_caderno_erros() ->> 'total')::integer;
  if (public.obter_caderno_erros() ->> 'pode_revisar')::boolean then raise exception 'gratuito nao deve revisar'; end if;
  begin
    perform public.iniciar_revisao_erros(1);
    raise exception 'gratuito conseguiu revisar';
  exception when insufficient_privilege then null;
  end;

  s := (public.iniciar_sessao(5, p_categoria => 'concurso') ->> 'sessao_id')::uuid;
  for q in select x.id, x.alternativas, x.gabarito from public.sessao_questoes sq join public.questoes x on x.id = sq.questao_id where sq.sessao_id = s order by sq.ordem loop
    perform public.responder_questao(s, q.id, (select coalesce(a->>'key', a->>'letra') from jsonb_array_elements(q.alternativas) a where upper(coalesce(a->>'key', a->>'letra')) <> upper(coalesce(q.gabarito, '')) limit 1), 5);
  end loop;

  if (public.obter_caderno_erros() ->> 'total')::integer <> antes then raise exception 'sessao aberta nao pode alimentar o caderno'; end if;
  perform public.finalizar_sessao(s);
  select count(*) into n from public.listar_questoes_erradas(u);
  if n <= antes then raise exception 'erros nao entraram no caderno'; end if;

  -- Premium de teste
  insert into public.assinaturas (user_id, plano, status, origem, inicio, periodo_fim)
  values (u, 'max', 'ativa', 'admin', now(), now() + interval '1 day');

  r := (public.iniciar_revisao_erros(1) ->> 'sessao_id')::uuid;
  select x.id, x.gabarito into q from public.sessao_questoes sq join public.questoes x on x.id = sq.questao_id where sq.sessao_id = r;
  errada := q.id;
  perform public.responder_questao(r, q.id, q.gabarito, 5);
  if (select pontos from public.sessao_questoes where sessao_id = r) <> 0 then raise exception 'revisao nao pode pontuar'; end if;
  perform public.finalizar_sessao(r);
  if exists (select 1 from public.listar_questoes_erradas(u) e where e.questao_id = errada) then raise exception 'acerto deve tirar do caderno'; end if;

  if has_function_privilege('anon', 'public.obter_caderno_erros()', 'execute')
     or has_function_privilege('anon', 'public.iniciar_revisao_erros(integer, smallint[], boolean)', 'execute')
     or has_function_privilege('authenticated', 'public.listar_questoes_erradas(uuid)', 'execute') then
    raise exception 'grants errados';
  end if;

  raise exception 'OK: caderno de erros';
end $t$;
