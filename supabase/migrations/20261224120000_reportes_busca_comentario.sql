-- Reportar erro, busca de questões no painel e comentário escrito à mão.

create table public.reportes_questao (
  id uuid primary key default gen_random_uuid(),
  questao_id uuid not null references public.questoes (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  motivo text not null check (motivo in ('gabarito', 'enunciado', 'comentario', 'imagem', 'outro')),
  descricao text not null default '' check (char_length(descricao) <= 1000),
  status text not null default 'aberto' check (status in ('aberto', 'resolvido')),
  criado_em timestamptz not null default now(),
  resolvido_em timestamptz,
  resolvido_por uuid references auth.users (id) on delete set null
);

create unique index reportes_questao_aberto_uk on public.reportes_questao (questao_id, user_id) where status = 'aberto';
create index reportes_questao_status_idx on public.reportes_questao (status, criado_em);
create index reportes_questao_user_idx on public.reportes_questao (user_id, criado_em);

alter table public.reportes_questao enable row level security;
revoke all on public.reportes_questao from public, anon, authenticated;
grant select, insert, update, delete on public.reportes_questao to service_role;

-- Só reporta quem recebeu a questão em um simulado; no máximo 20 por dia.
create function public.reportar_erro(p_questao_id uuid, p_motivo text, p_descricao text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.sessao_questoes as sq
    join public.sessoes as s on s.id = sq.sessao_id
    where s.user_id = auth.uid() and sq.questao_id = p_questao_id
  ) then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;
  if (select count(*) from public.reportes_questao where user_id = auth.uid() and criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Limite diário de reportes atingido.' using errcode = '53400';
  end if;
  insert into public.reportes_questao (questao_id, user_id, motivo, descricao)
  values (p_questao_id, auth.uid(), p_motivo, left(btrim(coalesce(p_descricao, '')), 1000))
  on conflict (questao_id, user_id) where status = 'aberto'
  do update set motivo = excluded.motivo, descricao = excluded.descricao;
end;
$$;

create function public.admin_listar_reportes()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(r) order by r.criado_em)
    from (
      select rq.id, q.codigo, rq.motivo, rq.descricao, rq.criado_em, q.ativo
      from public.reportes_questao as rq
      join public.questoes as q on q.id = rq.questao_id
      where rq.status = 'aberto'
      order by rq.criado_em
      limit 100
    ) as r
  ), '[]'::jsonb);
end;
$$;

create function public.admin_resolver_reporte(p_reporte_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  update public.reportes_questao
  set status = 'resolvido', resolvido_em = now(), resolvido_por = auth.uid()
  where id = p_reporte_id and status = 'aberto';
  if not found then
    raise exception 'Reporte não encontrado.' using errcode = 'P0002';
  end if;
end;
$$;

create function public.admin_listar_provas()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(t) order by t.nome)
    from (
      select p.id, p.nome,
        count(q.id)::int as total,
        (count(q.id) filter (where coalesce(btrim(q.justificativa), '') = ''))::int as sem_comentario
      from public.provas as p
      join public.prova_questoes as pq on pq.prova_id = p.id
      join public.questoes as q on q.id = pq.questao_id
      group by p.id, p.nome
    ) as t
  ), '[]'::jsonb);
end;
$$;

-- Busca por prova, número na prova e/ou trecho (sem diferenciar maiúsculas e acentos).
create function public.admin_buscar_questoes(
  p_texto text default null,
  p_prova_id uuid default null,
  p_numero integer default null,
  p_sem_comentario boolean default false
)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_de constant text := 'áàâãäéèêëíìîïóòôõöúùûüç';
  v_para constant text := 'aaaaaeeeeiiiiooooouuuuc';
  v_texto text := nullif(btrim(translate(lower(coalesce(p_texto, '')), 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuucaaaaaeeeeiiiiooooouuuuc')), '');
  v_resultado jsonb;
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  if v_texto is null and p_prova_id is null then
    raise exception 'Escolha uma prova ou digite um trecho.' using errcode = '22023';
  end if;

  with achadas as (
    select q.codigo, pq.numero, left(q.enunciado, 180) as trecho, q.ativo,
      coalesce(btrim(q.justificativa), '') <> '' as comentada
    from public.questoes as q
    left join public.prova_questoes as pq on pq.questao_id = q.id and pq.prova_id = p_prova_id
    left join public.textos_base as tb on tb.id = q.texto_base_id
    where (p_prova_id is null or pq.questao_id is not null)
      and (p_prova_id is null or p_numero is null or pq.numero = p_numero)
      and (not p_sem_comentario or coalesce(btrim(q.justificativa), '') = '')
      and (v_texto is null or position(v_texto in translate(lower(concat_ws(' ', q.enunciado, q.alternativas::text, tb.conteudo)), v_de, v_para)) > 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from achadas),
    'questoes', coalesce((
      select jsonb_agg(to_jsonb(l) order by l.numero, l.codigo)
      from (select * from achadas order by numero, codigo limit 200) as l
    ), '[]'::jsonb)
  ) into v_resultado;

  return v_resultado;
end;
$$;

-- Comentário escrito no painel. A origem 'professor' marca texto manual: lotes automáticos não devem sobrescrever.
create function public.admin_salvar_comentario(p_questao_id uuid, p_comentario text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_texto text := btrim(coalesce(p_comentario, ''));
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  if v_texto = '' or char_length(v_texto) > 8000 then
    raise exception 'O comentário precisa ter entre 1 e 8000 caracteres.' using errcode = '22023';
  end if;
  update public.questoes
  set meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object('comentario_no_painel', jsonb_build_object('por', auth.uid(), 'em', now(), 'anterior', justificativa)),
      justificativa = v_texto,
      justificativa_origem = 'professor',
      justificativa_revisada = true
  where id = p_questao_id;
  if not found then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_obter_resumo() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_hoje timestamptz := date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'usuarios_total', (select count(*) from auth.users),
    'usuarios_7_dias', (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'online_agora', (select count(*) from public.presenca_usuarios where visto_em >= now() - interval '5 minutes'),
    'respondidas_hoje', (select count(*) from public.sessao_questoes where respondida_em >= v_hoje),
    'respondidas_semana', (select count(*) from public.sessao_questoes where respondida_em >= public.inicio_semana_atual()),
    'assinantes_premium', (select count(distinct user_id) from public.assinaturas where plano = 'premium' and status = 'ativa' and (periodo_fim is null or periodo_fim > now())),
    'assinantes_max', (select count(distinct user_id) from public.assinaturas where plano = 'max' and status = 'ativa' and (periodo_fim is null or periodo_fim > now())),
    'questoes_ativas', (select count(*) from public.questoes where ativo),
    'questoes_inativas', (select count(*) from public.questoes where not ativo),
    'sem_comentario', (select count(*) from public.questoes where ativo and coalesce(btrim(justificativa), '') = ''),
    'reportes_abertos', (select count(*) from public.reportes_questao where status = 'aberto'),
    'primeira_sem_comentario', (select min(codigo) from public.questoes where ativo and coalesce(btrim(justificativa), '') = '')
  );
end;
$$;

create or replace function public.admin_obter_questao(p_codigo text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_questao jsonb;
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'id', q.id, 'codigo', q.codigo, 'enunciado', q.enunciado, 'imagens', q.imagens,
    'texto_base', case when tb.id is null then null
      else jsonb_build_object('titulo', tb.titulo, 'conteudo', tb.conteudo, 'fonte', tb.fonte, 'imagens', tb.imagens) end,
    'alternativas', q.alternativas, 'materia', m.nome, 'banca', b.nome, 'ano', q.ano,
    'cargo', coalesce('Vestibular ' || c.instituicao, c.nome), 'estado_prova', q.estado_prova,
    'anulada', q.status_gabarito = 'anulada', 'gabarito', q.gabarito, 'justificativa', q.justificativa,
    'ativo', q.ativo, 'flags', to_jsonb(coalesce(q.flags, '{}')),
    'prova', (select p.nome from public.provas as p where p.id = q.prova_id),
    'numero', q.numero,
    'anterior', (select max(a.codigo) from public.questoes as a where a.codigo < q.codigo),
    'proxima', (select min(p.codigo) from public.questoes as p where p.codigo > q.codigo),
    'proxima_sem_comentario', (select min(s.codigo) from public.questoes as s where s.codigo > q.codigo and s.ativo and coalesce(btrim(s.justificativa), '') = '')
  ) into v_questao
  from public.questoes as q
  join public.materias as m on m.id = q.materia_id
  left join public.bancas as b on b.id = q.banca_id
  left join public.cargos as c on c.id = q.cargo_id
  left join public.textos_base as tb on tb.id = q.texto_base_id
  where q.codigo = p_codigo;
  if v_questao is null then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;
  return v_questao;
end;
$$;

revoke all on function public.reportar_erro(uuid, text, text) from public, anon;
revoke all on function public.admin_listar_reportes() from public, anon;
revoke all on function public.admin_resolver_reporte(uuid) from public, anon;
revoke all on function public.admin_listar_provas() from public, anon;
revoke all on function public.admin_buscar_questoes(text, uuid, integer, boolean) from public, anon;
revoke all on function public.admin_salvar_comentario(uuid, text) from public, anon;
grant execute on function public.reportar_erro(uuid, text, text) to authenticated;
grant execute on function public.admin_listar_reportes() to authenticated;
grant execute on function public.admin_resolver_reporte(uuid) to authenticated;
grant execute on function public.admin_listar_provas() to authenticated;
grant execute on function public.admin_buscar_questoes(text, uuid, integer, boolean) to authenticated;
grant execute on function public.admin_salvar_comentario(uuid, text) to authenticated;
