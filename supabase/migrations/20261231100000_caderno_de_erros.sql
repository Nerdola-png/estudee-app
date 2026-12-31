-- Caderno de erros: questões cuja última resposta, em sessão finalizada, foi errada.
-- A contagem é de todos; montar a revisão é dos planos pagos. A revisão não pontua.

create or replace function public.listar_questoes_erradas(p_user_id uuid)
returns table (questao_id uuid, materia_id smallint, errada_em timestamptz)
language sql stable security definer set search_path = ''
as $$
  select u.questao_id, q.materia_id::smallint, u.em
  from (
    select distinct on (sq.questao_id) sq.questao_id, sq.correta, sq.respondida_em as em
    from public.sessao_questoes as sq
    join public.sessoes as s on s.id = sq.sessao_id
    where s.user_id = p_user_id and s.status = 'finalizado' and sq.respondida_em is not null
    order by sq.questao_id, sq.respondida_em desc
  ) as u
  join public.questoes as q on q.id = u.questao_id
  where u.correta is false and q.ativo and q.status_gabarito <> 'anulada';
$$;
revoke all on function public.listar_questoes_erradas(uuid) from public, anon, authenticated;

create or replace function public.obter_caderno_erros()
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_materias jsonb;
  v_total integer;
begin
  if v_user_id is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.nome, 'total', t.total) order by t.total desc, t.nome), '[]'::jsonb),
         coalesce(sum(t.total), 0)
  into v_materias, v_total
  from (
    select m.id, m.nome, count(*)::integer as total
    from public.listar_questoes_erradas(v_user_id) as e
    join public.materias as m on m.id = e.materia_id
    group by m.id, m.nome
  ) as t;

  return jsonb_build_object(
    'total', v_total,
    'materias', v_materias,
    'pode_revisar', public.plano_atual_usuario() <> 'gratuito'
  );
end;
$$;
revoke all on function public.obter_caderno_erros() from public, anon;
grant execute on function public.obter_caderno_erros() to authenticated;

create or replace function public.iniciar_revisao_erros(
  p_total_questoes integer,
  p_materia_ids smallint[] default null,
  p_mostrar_gabarito_agora boolean default true
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_plano text;
  v_limite integer;
  v_max integer;
  v_usadas integer;
  v_restantes integer;
  v_sessao_id uuid;
  v_inseridas integer;
begin
  if v_user_id is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  v_plano := public.plano_atual_usuario();
  if v_plano = 'gratuito' then
    raise exception 'A revisão do caderno de erros é exclusiva dos planos Premium e Max.' using errcode = '42501';
  end if;

  select limite_semanal, max_por_simulado into v_limite, v_max
  from public.planos_config where plano = v_plano;

  if p_total_questoes is null or p_total_questoes < 1 or p_total_questoes > v_max then
    raise exception 'Escolha entre 1 e % questões para o seu plano.', v_max using errcode = '22023';
  end if;

  if v_limite is not null then
    select count(*)::integer into v_usadas
    from public.sessao_questoes as sq
    join public.sessoes as s on s.id = sq.sessao_id
    where s.user_id = v_user_id
      and s.modo <> 'prova_completa'
      and sq.respondida_em >= public.inicio_semana_atual();
    v_restantes := greatest(v_limite - v_usadas, 0);
    if p_total_questoes > v_restantes then
      raise exception 'Você tem % questões restantes nesta semana; escolha uma revisão menor.', v_restantes
        using errcode = '53400';
    end if;
  end if;

  insert into public.sessoes (user_id, modo, filtros, total_questoes, ultima_atividade_em)
  values (
    v_user_id,
    'revisao_erros',
    jsonb_build_object(
      'banca_ids', '[]'::jsonb,
      'materia_ids', coalesce(to_jsonb(p_materia_ids), '[]'::jsonb),
      'vestibulares', '[]'::jsonb,
      'mostrar_gabarito_agora', coalesce(p_mostrar_gabarito_agora, true)
    ),
    p_total_questoes,
    clock_timestamp()
  )
  returning id into v_sessao_id;

  -- erros mais antigos primeiro
  insert into public.sessao_questoes (sessao_id, questao_id, ordem)
  select v_sessao_id, e.questao_id, (row_number() over (order by e.errada_em, e.questao_id))::smallint
  from public.listar_questoes_erradas(v_user_id) as e
  where coalesce(cardinality(p_materia_ids), 0) = 0 or e.materia_id = any(p_materia_ids)
  order by e.errada_em, e.questao_id
  limit p_total_questoes;

  get diagnostics v_inseridas = row_count;
  if v_inseridas <> p_total_questoes then
    raise exception 'Há apenas % questões no caderno para essas matérias.', v_inseridas using errcode = 'P0002';
  end if;

  return jsonb_build_object('sessao_id', v_sessao_id, 'total_questoes', v_inseridas);
end;
$$;
revoke all on function public.iniciar_revisao_erros(integer, smallint[], boolean) from public, anon;
grant execute on function public.iniciar_revisao_erros(integer, smallint[], boolean) to authenticated;

-- na revisão o aluno já viu o gabarito: o acerto é registrado, mas não vale pontos
do $mig$
declare
  v_def text;
  v_novo text;
begin
  select pg_get_functiondef('public.responder_questao(uuid, uuid, text, integer)'::regprocedure) into v_def;
  v_novo := regexp_replace(v_def,
    $r$(\s+select\s+p\.pontos_base,)$r$,
    $s$
    if v_sessao.modo = 'revisao_erros' then
        v_pontua_ranking := false;
    end if;
\1$s$);
  if v_novo = v_def then
    raise exception 'responder_questao: trecho não encontrado';
  end if;
  execute v_novo;
end
$mig$;
