-- ENEM: prova em dois dias e escolha de inglês/espanhol na prova completa.
alter table public.questoes add column idioma text check (idioma in ('ingles', 'espanhol'));
comment on column public.questoes.idioma is 'Língua estrangeira à escolha (ENEM); nulo nas demais questões.';

alter table public.provas add column dia smallint not null default 0 check (dia between 0 and 9);
comment on column public.provas.dia is 'Dia do exame quando a prova é dividida (ENEM: 1 e 2); 0 nas demais.';
alter table public.provas drop constraint provas_banca_id_ano_cargo_id_estado_key;
alter table public.provas add constraint provas_banca_id_ano_cargo_id_estado_dia_key unique (banca_id, ano, cargo_id, estado, dia);

-- total_questoes é o que o candidato responde: numa prova com idioma, conta só um deles.
create or replace function public.listar_provas_completas()
returns jsonb
language plpgsql
stable security definer
set search_path to ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', p.id,
        'nome', p.nome,
        'banca', b.nome,
        'ano', p.ano,
        'estado', p.estado,
        'total_questoes', p.total_questoes,
        'duracao_minutos', p.total_questoes * 3,
        'idiomas', c.ingles > 0
      )
      order by b.nome, p.ano desc, p.nome
    )
    from public.provas as p
    left join public.bancas as b on b.id = p.banca_id
    cross join lateral (
      select
        count(*) filter (where q.idioma is null) as comuns,
        count(*) filter (where q.idioma = 'ingles') as ingles,
        count(*) filter (where q.idioma = 'espanhol') as espanhol
      from public.prova_questoes as pq
      join public.questoes as q on q.id = pq.questao_id
      where pq.prova_id = p.id and q.ativo
    ) as c
    where p.total_questoes > 0
      and c.comuns + c.ingles = p.total_questoes
      and c.ingles = c.espanhol
  ), '[]'::jsonb);
end;
$$;

drop function public.iniciar_prova_completa(uuid);

create function public.iniciar_prova_completa(p_prova_id uuid, p_idioma text default null)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_total integer;
  v_comuns integer;
  v_ingles integer;
  v_espanhol integer;
  v_idioma text;
  v_sessao_id uuid;
  v_inicio timestamptz := clock_timestamp();
  v_prazo timestamptz;
  v_inseridas integer;
begin
  if v_user_id is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  if public.plano_atual_usuario() = 'gratuito' then
    raise exception 'A prova completa é exclusiva dos planos Premium e Max.' using errcode = '42501';
  end if;

  select p.total_questoes into v_total from public.provas as p where p.id = p_prova_id;

  select
    count(*) filter (where q.idioma is null),
    count(*) filter (where q.idioma = 'ingles'),
    count(*) filter (where q.idioma = 'espanhol')
  into v_comuns, v_ingles, v_espanhol
  from public.prova_questoes as pq
  join public.questoes as q on q.id = pq.questao_id
  where pq.prova_id = p_prova_id and q.ativo;

  if v_total is null or v_total <= 0 or v_comuns + v_ingles <> v_total or v_ingles <> v_espanhol then
    raise exception 'Esta prova ainda não está disponível como prova completa.' using errcode = 'P0002';
  end if;

  if v_ingles > 0 then
    if p_idioma is null or p_idioma not in ('ingles', 'espanhol') then
      raise exception 'Escolha inglês ou espanhol para começar.' using errcode = '22023';
    end if;
    v_idioma := p_idioma;
  end if;

  v_prazo := v_inicio + make_interval(mins => v_total * 3);

  insert into public.sessoes (user_id, modo, filtros, total_questoes, ultima_atividade_em, prova_id, prazo_fim)
  values (
    v_user_id,
    'prova_completa',
    jsonb_build_object(
      'banca_ids', '[]'::jsonb,
      'materia_ids', '[]'::jsonb,
      'vestibulares', '[]'::jsonb,
      'mostrar_gabarito_agora', false,
      'prova_id', p_prova_id,
      'idioma', v_idioma
    ),
    v_total,
    v_inicio,
    p_prova_id,
    v_prazo
  )
  returning id into v_sessao_id;

  insert into public.sessao_questoes (sessao_id, questao_id, ordem)
  select v_sessao_id, q.id, (row_number() over (order by pq.numero))::smallint
  from public.prova_questoes as pq
  join public.questoes as q on q.id = pq.questao_id
  where pq.prova_id = p_prova_id and q.ativo and (q.idioma is null or q.idioma = v_idioma);

  get diagnostics v_inseridas = row_count;
  if v_inseridas <> v_total then
    raise exception 'Não foi possível montar a prova completa. Tente novamente.' using errcode = 'P0002';
  end if;

  return jsonb_build_object('sessao_id', v_sessao_id, 'total_questoes', v_inseridas, 'prazo_fim', v_prazo);
end;
$$;

revoke all on function public.iniciar_prova_completa(uuid, text) from public, anon;
grant execute on function public.iniciar_prova_completa(uuid, text) to authenticated, service_role;
