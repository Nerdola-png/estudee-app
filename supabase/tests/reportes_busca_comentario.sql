-- Reportar erro, busca e comentário manual. Roda em transação e desfaz tudo no final.
begin;

do $$
declare v_funcao text;
begin
  foreach v_funcao in array array[
    'public.reportar_erro(uuid,text,text)', 'public.admin_listar_reportes()', 'public.admin_resolver_reporte(uuid)',
    'public.admin_listar_provas()', 'public.admin_buscar_questoes(text,uuid,integer,boolean)', 'public.admin_salvar_comentario(uuid,text)'
  ] loop
    if has_function_privilege('anon', v_funcao, 'EXECUTE') then raise exception 'anon can execute %', v_funcao; end if;
    if not has_function_privilege('authenticated', v_funcao, 'EXECUTE') then raise exception 'authenticated cannot execute %', v_funcao; end if;
  end loop;
  if has_table_privilege('authenticated', 'public.reportes_questao', 'SELECT,INSERT,UPDATE,DELETE')
    or has_table_privilege('anon', 'public.reportes_questao', 'SELECT,INSERT,UPDATE,DELETE') then
    raise exception 'app users access reportes_questao';
  end if;
end; $$;

-- Usuário sem simulado e sem ser criador.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

do $$
begin
  begin perform public.reportar_erro(gen_random_uuid(), 'outro', ''); raise exception 'reported an unseen question';
  exception when no_data_found then null; end;
  begin perform public.admin_listar_reportes(); raise exception 'non-admin listed reports';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_resolver_reporte(gen_random_uuid()); raise exception 'non-admin resolved a report';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_listar_provas(); raise exception 'non-admin listed exams';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_buscar_questoes('direito'); raise exception 'non-admin searched';
  exception when insufficient_privilege then null; end;
  begin perform public.admin_salvar_comentario(gen_random_uuid(), 'x'); raise exception 'non-admin wrote a comment';
  exception when insufficient_privilege then null; end;
end; $$;

reset role;

-- Um usuário real que já fez simulado reporta; o criador lê, resolve, busca e comenta.
select set_config('teste.questao', sq.questao_id::text, true), set_config('request.jwt.claims', json_build_object('sub', s.user_id, 'role', 'authenticated')::text, true)
from public.sessao_questoes sq join public.sessoes s on s.id = sq.sessao_id limit 1;
set local role authenticated;

do $$
begin
  perform public.reportar_erro(current_setting('teste.questao')::uuid, 'gabarito', 'primeiro');
  perform public.reportar_erro(current_setting('teste.questao')::uuid, 'enunciado', 'segundo');
end; $$;

reset role;
select set_config('request.jwt.claims', json_build_object('sub', (select user_id from public.administradores limit 1), 'role', 'authenticated')::text, true);
set local role authenticated;

do $$
declare
  v_lista jsonb;
  v_prova jsonb;
  v_busca jsonb;
  v_questao jsonb;
begin
  v_lista := public.admin_listar_reportes();
  if jsonb_array_length(v_lista) <> 1 or v_lista->0->>'motivo' <> 'enunciado' then raise exception 'bad reports %', v_lista; end if;
  perform public.admin_resolver_reporte((v_lista->0->>'id')::uuid);
  if jsonb_array_length(public.admin_listar_reportes()) <> 0 then raise exception 'report still open'; end if;

  v_prova := public.admin_listar_provas()->0;
  v_busca := public.admin_buscar_questoes(null, (v_prova->>'id')::uuid, 1, false);
  if (v_busca->>'total')::int <> 1 then raise exception 'search by number: %', v_busca; end if;
  if (public.admin_buscar_questoes('CONSTITUICAO')->>'total')::int = 0 then raise exception 'accent-insensitive search found nothing'; end if;
  begin perform public.admin_buscar_questoes('  '); raise exception 'empty search accepted';
  exception when invalid_parameter_value then null; end;

  v_questao := public.admin_obter_questao(public.admin_obter_resumo()->>'primeira_sem_comentario');
  perform public.admin_salvar_comentario((v_questao->>'id')::uuid, '  Comentário de teste.  ');
  if public.admin_obter_questao(v_questao->>'codigo')->>'justificativa' <> 'Comentário de teste.' then raise exception 'comment not saved'; end if;
  begin perform public.admin_salvar_comentario((v_questao->>'id')::uuid, '   '); raise exception 'empty comment accepted';
  exception when invalid_parameter_value then null; end;
end; $$;

reset role;
select 'ok' as reportes_busca_comentario;
rollback;
