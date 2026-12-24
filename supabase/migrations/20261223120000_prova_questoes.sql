-- Vínculo prova ↔ questão. Questões idênticas em vários cargos (ex.: bloco de conhecimentos gerais) existem uma
-- única vez em public.questoes (conteudo_hash único) e ficam presas à primeira prova que as trouxe; esta tabela
-- diz a quais provas cada questão pertence, para a prova completa listar e montar todas as questões previstas.

create table public.prova_questoes (
  prova_id uuid not null references public.provas (id) on delete cascade,
  questao_id uuid not null references public.questoes (id) on delete cascade,
  numero smallint not null check (numero > 0),
  primary key (prova_id, questao_id),
  unique (prova_id, numero)
);

create index prova_questoes_questao_idx on public.prova_questoes (questao_id);

alter table public.prova_questoes enable row level security;
revoke all on public.prova_questoes from public, anon, authenticated;
grant select, insert, update, delete on public.prova_questoes to service_role;

-- Questões já presas a uma prova entram com a própria numeração.
insert into public.prova_questoes (prova_id, questao_id, numero)
select q.prova_id, q.id, q.numero
from public.questoes as q
where q.prova_id is not null and q.numero > 0
on conflict do nothing;

-- Provas disponíveis: duração preenchida e todas as questões previstas ativas (inclui as compartilhadas).
create or replace function public.listar_provas_completas()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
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
        'duracao_minutos', p.duracao_minutos
      )
      order by b.nome, p.ano desc, p.nome
    )
    from public.provas as p
    left join public.bancas as b on b.id = p.banca_id
    where p.duracao_minutos is not null
      and p.total_questoes > 0
      and (
        select count(*)
        from public.prova_questoes as pq
        join public.questoes as q on q.id = pq.questao_id
        where pq.prova_id = p.id and q.ativo
      ) = p.total_questoes
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.listar_provas_completas() from public, anon;
grant execute on function public.listar_provas_completas() to authenticated;

create or replace function public.iniciar_prova_completa(p_prova_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_duracao smallint;
  v_total integer;
  v_ativas integer;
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

  select p.duracao_minutos, p.total_questoes into v_duracao, v_total
  from public.provas as p
  where p.id = p_prova_id;

  select count(*)::integer into v_ativas
  from public.prova_questoes as pq
  join public.questoes as q on q.id = pq.questao_id
  where pq.prova_id = p_prova_id and q.ativo;

  if v_duracao is null or v_total is null or v_total <= 0 or v_ativas <> v_total then
    raise exception 'Esta prova ainda não está disponível como prova completa.' using errcode = 'P0002';
  end if;

  v_prazo := v_inicio + make_interval(mins => v_duracao);

  insert into public.sessoes (user_id, modo, filtros, total_questoes, ultima_atividade_em, prova_id, prazo_fim)
  values (
    v_user_id,
    'prova_completa',
    jsonb_build_object(
      'banca_ids', '[]'::jsonb,
      'materia_ids', '[]'::jsonb,
      'vestibulares', '[]'::jsonb,
      'mostrar_gabarito_agora', false,
      'prova_id', p_prova_id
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
  where pq.prova_id = p_prova_id and q.ativo;

  get diagnostics v_inseridas = row_count;
  if v_inseridas <> v_total then
    raise exception 'Não foi possível montar a prova completa. Tente novamente.' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'sessao_id', v_sessao_id,
    'total_questoes', v_inseridas,
    'prazo_fim', v_prazo
  );
end;
$$;

revoke all on function public.iniciar_prova_completa(uuid) from public, anon;
grant execute on function public.iniciar_prova_completa(uuid) to authenticated;
