-- Painel de criadores: quem é administrador, sinal de "online" e as RPCs do painel.
-- Administradores só são incluídos ou removidos por fora do app (SQL ou service_role):
--   insert into public.administradores (user_id) select id from auth.users where email = '...';

create table public.administradores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);

alter table public.administradores enable row level security;
revoke all on public.administradores from public, anon, authenticated;
grant select, insert, update, delete on public.administradores to service_role;

-- Último sinal de cada usuário logado com o site aberto; só a última data é guardada.
create table public.presenca_usuarios (
  user_id uuid primary key references auth.users (id) on delete cascade,
  visto_em timestamptz not null default now()
);

create index presenca_usuarios_visto_em_idx on public.presenca_usuarios (visto_em);

alter table public.presenca_usuarios enable row level security;
revoke all on public.presenca_usuarios from public, anon, authenticated;
grant select, insert, update, delete on public.presenca_usuarios to service_role;

create function public.registrar_presenca()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  insert into public.presenca_usuarios (user_id, visto_em)
  values (auth.uid(), now())
  on conflict (user_id) do update set visto_em = excluded.visto_em;
end;
$$;

create function public.eh_administrador()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.administradores where user_id = (select auth.uid()));
$$;

create function public.admin_obter_resumo()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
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
    'assinantes_premium', (
      select count(distinct user_id) from public.assinaturas
      where plano = 'premium' and status = 'ativa' and (periodo_fim is null or periodo_fim > now())
    ),
    'assinantes_max', (
      select count(distinct user_id) from public.assinaturas
      where plano = 'max' and status = 'ativa' and (periodo_fim is null or periodo_fim > now())
    ),
    'questoes_ativas', (select count(*) from public.questoes where ativo),
    'questoes_inativas', (select count(*) from public.questoes where not ativo)
  );
end;
$$;

-- Questão pelo número (codigo), no formato da tela do simulado, com gabarito e comentário.
-- Não cria sessão, não registra resposta e não consome cota.
create function public.admin_obter_questao(p_codigo text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_questao jsonb;
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'id', q.id,
    'codigo', q.codigo,
    'enunciado', q.enunciado,
    'imagens', q.imagens,
    'texto_base', case
      when tb.id is null then null
      else jsonb_build_object('titulo', tb.titulo, 'conteudo', tb.conteudo, 'fonte', tb.fonte, 'imagens', tb.imagens)
    end,
    'alternativas', q.alternativas,
    'materia', m.nome,
    'banca', b.nome,
    'ano', q.ano,
    'cargo', coalesce('Vestibular ' || c.instituicao, c.nome),
    'estado_prova', q.estado_prova,
    'anulada', q.status_gabarito = 'anulada',
    'gabarito', q.gabarito,
    'justificativa', q.justificativa,
    'ativo', q.ativo,
    'flags', to_jsonb(coalesce(q.flags, '{}')),
    'anterior', (select max(a.codigo) from public.questoes as a where a.codigo < q.codigo),
    'proxima', (select min(p.codigo) from public.questoes as p where p.codigo > q.codigo)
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

create function public.admin_definir_questao_ativa(p_questao_id uuid, p_ativo boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_questao public.questoes%rowtype;
begin
  if not public.eh_administrador() then
    raise exception 'Acesso restrito aos criadores.' using errcode = '42501';
  end if;

  select * into v_questao from public.questoes where id = p_questao_id for update;

  if not found then
    raise exception 'Questão não encontrada.' using errcode = 'P0002';
  end if;

  -- Reativar exige gabarito definitivo (ou questão anulada). O comentário não é exigido:
  -- há questões ativas ainda sem comentário, e exigir impediria desfazer uma desativação.
  if p_ativo and (
    v_questao.status_gabarito::text not in ('definitivo', 'anulada')
    or (v_questao.gabarito is null and v_questao.status_gabarito::text <> 'anulada')
  ) then
    raise exception 'Para ativar, a questão precisa de gabarito definitivo.' using errcode = '23514';
  end if;

  update public.questoes
  set ativo = p_ativo,
      meta = coalesce(meta, '{}'::jsonb)
        || jsonb_build_object('alterada_no_painel', jsonb_build_object('por', auth.uid(), 'em', now(), 'ativo', p_ativo))
  where id = p_questao_id;

  return p_ativo;
end;
$$;

revoke all on function public.registrar_presenca() from public, anon;
revoke all on function public.eh_administrador() from public, anon;
revoke all on function public.admin_obter_resumo() from public, anon;
revoke all on function public.admin_obter_questao(text) from public, anon;
revoke all on function public.admin_definir_questao_ativa(uuid, boolean) from public, anon;

grant execute on function public.registrar_presenca() to authenticated;
grant execute on function public.eh_administrador() to authenticated;
grant execute on function public.admin_obter_resumo() to authenticated;
grant execute on function public.admin_obter_questao(text) to authenticated;
grant execute on function public.admin_definir_questao_ativa(uuid, boolean) to authenticated;
