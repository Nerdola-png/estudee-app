-- Cota semanal de questões respondidas por plano (gratuito 40, premium 250, max ilimitado).
-- A semana vai de segunda 00:00 a domingo 23:59 em America/Sao_Paulo. Só conta questão respondida.

-- 1. Planos: novo plano "max" e limites por plano.
alter table public.planos_config drop constraint planos_config_plano_check;
alter table public.planos_config add constraint planos_config_plano_check
  check (plano = any (array['gratuito'::text, 'premium'::text, 'max'::text]));

alter table public.assinaturas drop constraint assinaturas_plano_check;
alter table public.assinaturas add constraint assinaturas_plano_check
  check (plano = any (array['gratuito'::text, 'premium'::text, 'max'::text]));

alter table public.planos_config
  add column limite_semanal integer check (limite_semanal is null or limite_semanal > 0),
  add column max_por_simulado integer not null default 40 check (max_por_simulado >= 5);

update public.planos_config set limite_semanal = 40, max_por_simulado = 40 where plano = 'gratuito';
update public.planos_config set limite_semanal = 250, max_por_simulado = 100 where plano = 'premium';

insert into public.planos_config (plano, tamanhos_permitidos, ranking_visivel, limite_semanal, max_por_simulado)
values ('max', array[10,20,30,40,50,60,70,80,90,100], true, null, 200);

-- 2. Início da semana atual (segunda 00:00 em São Paulo). Uso interno.
create or replace function public.inicio_semana_atual()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select date_trunc('week', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo';
$$;

revoke all on function public.inicio_semana_atual() from public, anon, authenticated;

-- 3. Quanto o usuário já respondeu na semana e quanto ainda pode.
create or replace function public.obter_cota_semanal()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_plano text;
  v_limite integer;
  v_max integer;
  v_inicio timestamptz := public.inicio_semana_atual();
  v_usadas integer;
  v_restantes integer;
begin
  if v_user_id is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  v_plano := public.plano_atual_usuario();
  select limite_semanal, max_por_simulado into v_limite, v_max
  from public.planos_config where plano = v_plano;

  select count(*)::integer into v_usadas
  from public.sessao_questoes sq
  join public.sessoes s on s.id = sq.sessao_id
  where s.user_id = v_user_id
    and sq.respondida_em >= v_inicio;

  v_restantes := case when v_limite is null then null else greatest(v_limite - v_usadas, 0) end;

  return jsonb_build_object(
    'plano', v_plano,
    'limite_semanal', v_limite,
    'usadas', v_usadas,
    'restantes', v_restantes,
    'max_por_simulado', v_max,
    'maximo_agora', case when v_restantes is null then v_max else least(v_restantes, v_max) end,
    'renova_em', (v_inicio at time zone 'America/Sao_Paulo' + interval '7 days') at time zone 'America/Sao_Paulo'
  );
end;
$$;

revoke all on function public.obter_cota_semanal() from public, anon;
grant execute on function public.obter_cota_semanal() to authenticated;

-- 4. iniciar_sessao: o tamanho vai de 5 até o menor entre o que sobra na semana e o máximo do plano.
create or replace function public.iniciar_sessao(
  p_total_questoes integer,
  p_banca_ids smallint[] default null,
  p_materia_ids smallint[] default null,
  p_mostrar_gabarito_agora boolean default true,
  p_vestibulares text[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user_id uuid := auth.uid();
    v_plano text;
    v_limite integer;
    v_max integer;
    v_usadas integer;
    v_restantes integer;
    v_sessao_id uuid;
    v_total_elegivel integer;
    v_total_inserido integer;
begin
    if v_user_id is null then
        raise exception 'Autenticação necessária.' using errcode = '28000';
    end if;

    v_plano := public.plano_atual_usuario();
    select limite_semanal, max_por_simulado into v_limite, v_max
    from public.planos_config
    where plano = v_plano;

    if p_total_questoes is null or p_total_questoes < 5 or p_total_questoes > v_max then
        raise exception 'Escolha entre 5 e % questões para o seu plano.', v_max using errcode = '22023';
    end if;

    if v_limite is not null then
        select count(*)::integer into v_usadas
        from public.sessao_questoes sq
        join public.sessoes s on s.id = sq.sessao_id
        where s.user_id = v_user_id
          and sq.respondida_em >= public.inicio_semana_atual();
        v_restantes := greatest(v_limite - v_usadas, 0);

        if p_total_questoes > v_restantes then
            raise exception 'Você tem % questões restantes nesta semana; escolha um simulado menor.', v_restantes
                using errcode = '53400';
        end if;
    end if;

    if coalesce(cardinality(p_banca_ids), 0) > 0 and exists (
        select 1
        from unnest(p_banca_ids) as banca_id
        where not exists (select 1 from public.bancas where id = banca_id)
    ) then
        raise exception 'Uma ou mais bancas são inválidas.' using errcode = '22023';
    end if;

    if coalesce(cardinality(p_materia_ids), 0) > 0 and exists (
        select 1
        from unnest(p_materia_ids) as materia_id
        where not exists (select 1 from public.materias where id = materia_id)
    ) then
        raise exception 'Uma ou mais matérias são inválidas.' using errcode = '22023';
    end if;

    if coalesce(cardinality(p_vestibulares), 0) > 0 and exists (
        select 1
        from unnest(p_vestibulares) as sigla
        where not exists (select 1 from public.cargos where instituicao = sigla)
    ) then
        raise exception 'Um ou mais vestibulares são inválidos.' using errcode = '22023';
    end if;

    select count(*) into v_total_elegivel
    from public.questoes as q
    where q.ativo
      and (coalesce(cardinality(p_banca_ids), 0) = 0 or q.banca_id = any(p_banca_ids))
      and (coalesce(cardinality(p_materia_ids), 0) = 0 or q.materia_id = any(p_materia_ids))
      and (coalesce(cardinality(p_vestibulares), 0) = 0 or q.cargo_id in (
        select c.id from public.cargos as c where c.instituicao = any(p_vestibulares)
      ))
      and (
        q.status_gabarito = 'anulada'
        or exists (
          select 1
          from jsonb_array_elements(q.alternativas) as alternativa
          where upper(trim(coalesce(alternativa->>'key', alternativa->>'letra'))) = upper(trim(q.gabarito))
        )
      );

    if v_total_elegivel < p_total_questoes then
        raise exception 'Há apenas % questões elegíveis para esses filtros; reduza o tamanho do simulado.',
            v_total_elegivel using errcode = 'P0002';
    end if;

    insert into public.sessoes (user_id, modo, filtros, total_questoes, ultima_atividade_em)
    values (
        v_user_id,
        'simulado',
        jsonb_build_object(
            'banca_ids', coalesce(to_jsonb(p_banca_ids), '[]'::jsonb),
            'materia_ids', coalesce(to_jsonb(p_materia_ids), '[]'::jsonb),
            'vestibulares', coalesce(to_jsonb(p_vestibulares), '[]'::jsonb),
            'mostrar_gabarito_agora', coalesce(p_mostrar_gabarito_agora, true)
        ),
        p_total_questoes,
        clock_timestamp()
    )
    returning id into v_sessao_id;

    with candidatas as (
        select
            q.id,
            exists (
                select 1
                from public.questoes_pontuadas as qp
                where qp.user_id = v_user_id
                  and qp.questao_id = q.id
            ) as ja_pontuada,
            random() as sorteio
        from public.questoes as q
        where q.ativo
          and (coalesce(cardinality(p_banca_ids), 0) = 0 or q.banca_id = any(p_banca_ids))
          and (coalesce(cardinality(p_materia_ids), 0) = 0 or q.materia_id = any(p_materia_ids))
          and (coalesce(cardinality(p_vestibulares), 0) = 0 or q.cargo_id in (
            select c.id from public.cargos as c where c.instituicao = any(p_vestibulares)
          ))
          and (
            q.status_gabarito = 'anulada'
            or exists (
              select 1
              from jsonb_array_elements(q.alternativas) as alternativa
              where upper(trim(coalesce(alternativa->>'key', alternativa->>'letra'))) = upper(trim(q.gabarito))
            )
          )
    ), selecionadas as (
        select
            id,
            row_number() over (order by ja_pontuada, sorteio)::smallint as ordem
        from candidatas
        order by ja_pontuada, sorteio
        limit p_total_questoes
    )
    insert into public.sessao_questoes (sessao_id, questao_id, ordem)
    select v_sessao_id, selecionadas.id, selecionadas.ordem
    from selecionadas;

    get diagnostics v_total_inserido = row_count;

    if v_total_inserido <> p_total_questoes then
        raise exception 'Não foi possível montar o simulado completo. Tente novamente.' using errcode = 'P0002';
    end if;

    return jsonb_build_object(
        'sessao_id', v_sessao_id,
        'total_questoes', v_total_inserido
    );
end;
$$;

-- 5. Ativação manual de Pix com escolha do plano (substitui a função de 3 parâmetros: sem sobrecarga).
drop function public.registrar_assinatura_pix_manual(uuid, integer, uuid);

create function public.registrar_assinatura_pix_manual(
  p_user_id uuid,
  p_periodo_dias integer,
  p_ativado_por uuid,
  p_plano text default 'premium'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_assinatura_id uuid;
  v_inicio timestamptz := clock_timestamp();
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Operação administrativa não autorizada.' using errcode = '42501';
  end if;

  if p_user_id is null or p_ativado_por is null
    or p_periodo_dias is null or p_periodo_dias not between 1 and 365
  then
    raise exception 'Usuário, operador e período de acesso válidos são obrigatórios.' using errcode = '22023';
  end if;

  if p_plano is null or p_plano not in ('premium', 'max') then
    raise exception 'Plano inválido: use premium ou max.' using errcode = '22023';
  end if;

  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'Usuário não encontrado.' using errcode = 'P0002';
  end if;

  if not exists (select 1 from auth.users where id = p_ativado_por) then
    raise exception 'Operador não encontrado.' using errcode = 'P0002';
  end if;

  update public.assinaturas
  set plano = 'gratuito',
      status = 'cancelada',
      atualizado_em = v_inicio
  where user_id = p_user_id
    and status = 'ativa';

  insert into public.assinaturas (
    user_id, plano, status, inicio, periodo_fim, origem, ativado_por, atualizado_em
  )
  values (
    p_user_id, p_plano, 'ativa', v_inicio,
    v_inicio + make_interval(days => p_periodo_dias),
    'pix_manual', p_ativado_por, v_inicio
  )
  returning id into v_assinatura_id;

  return v_assinatura_id;
end;
$$;

revoke all on function public.registrar_assinatura_pix_manual(uuid, integer, uuid, text) from public, anon, authenticated;
grant execute on function public.registrar_assinatura_pix_manual(uuid, integer, uuid, text) to service_role;

-- 6. responder_questao: bloqueia nova resposta quando a cota da semana acabou.
create or replace function public.responder_questao(
  p_sessao_id uuid,
  p_questao_id uuid,
  p_resposta text,
  p_tempo_ativo_segundos integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user_id uuid := auth.uid();
    v_sessao public.sessoes%rowtype;
    v_status_gabarito public.status_gabarito;
    v_resposta_existente character(1);
    v_resposta character(1);
    v_gabarito character(1);
    v_justificativa text;
    v_justificativa_alternativas jsonb;
    v_alternativas jsonb;
    v_exibida_em timestamptz;
    v_t_ref integer;
    v_peso integer;
    v_tempo_ms integer;
    v_tempo_valido boolean;
    v_acertou boolean;
    v_pontua_ranking boolean := false;
    v_sequencia smallint := 0;
    v_ultima_sequencia smallint;
    v_ultima_correta boolean;
    v_pontos_base numeric(12, 2);
    v_bonus_tempo numeric(6, 4);
    v_mult_sequencia numeric(4, 2);
    v_pontos numeric(14, 2);
    v_formula smallint := 1;
    v_linhas_inseridas integer;
    v_now timestamptz := clock_timestamp();
    v_mostrar_gabarito_agora boolean;
    v_limite integer;
    v_usadas integer;
begin
    if v_user_id is null then
        raise exception 'Autenticação necessária.' using errcode = '28000';
    end if;

    if p_resposta is null or length(trim(p_resposta)) <> 1 then
        raise exception 'Informe uma única alternativa.' using errcode = '22023';
    end if;

    if p_tempo_ativo_segundos is not null
        and (p_tempo_ativo_segundos < 0 or p_tempo_ativo_segundos > 2592000)
    then
        raise exception 'Tempo ativo inválido.' using errcode = '22023';
    end if;

    v_resposta := upper(trim(p_resposta))::character(1);

    select * into v_sessao
    from public.sessoes
    where id = p_sessao_id and user_id = v_user_id
    for update;

    if not found then
        raise exception 'Sessão não encontrada.' using errcode = 'P0002';
    end if;

    v_mostrar_gabarito_agora := coalesce(
        (v_sessao.filtros->>'mostrar_gabarito_agora')::boolean,
        true
    );
    select
        sq.resposta,
        sq.exibida_em,
        q.gabarito,
        q.justificativa,
        q.justificativa_alternativas,
        q.alternativas,
        q.status_gabarito,
        q.t_ref_segundos,
        q.peso_dificuldade
    into
        v_resposta_existente,
        v_exibida_em,
        v_gabarito,
        v_justificativa,
        v_justificativa_alternativas,
        v_alternativas,
        v_status_gabarito,
        v_t_ref,
        v_peso
    from public.sessao_questoes as sq
    join public.questoes as q on q.id = sq.questao_id
    where sq.sessao_id = p_sessao_id and sq.questao_id = p_questao_id
    for update of sq;

    if not found then
        raise exception 'Questão não pertence a esta sessão.' using errcode = '22023';
    end if;

    if v_resposta_existente is not null then
        if v_resposta_existente <> v_resposta then
            raise exception 'Esta questão já foi respondida.' using errcode = '55000';
        end if;

        if v_mostrar_gabarito_agora then
            return jsonb_build_object(
                'acertou', v_status_gabarito = 'anulada' or upper(trim(v_resposta_existente)) = upper(trim(v_gabarito)),
                'anulada', v_status_gabarito = 'anulada',
                'gabarito', case when v_status_gabarito = 'anulada' then null else v_gabarito end,
                'justificativa', v_justificativa,
                'justificativa_alternativas', v_justificativa_alternativas,
                'finalizada', v_sessao.status = 'finalizado'
            );
        end if;

        return jsonb_build_object(
            'acertou', v_status_gabarito = 'anulada' or upper(trim(v_resposta_existente)) = upper(trim(v_gabarito)),
            'anulada', v_status_gabarito = 'anulada',
            'finalizada', v_sessao.status = 'finalizado'
        );
    end if;

    if v_sessao.status <> 'em_andamento' then
        raise exception 'A sessão não está em andamento.' using errcode = '55000';
    end if;

    -- Cota semanal: só bloqueia uma resposta nova (retry de resposta já gravada passou acima).
    select pc.limite_semanal into v_limite
    from public.planos_config as pc
    where pc.plano = public.plano_atual_usuario();

    if v_limite is not null then
        select count(*)::integer into v_usadas
        from public.sessao_questoes as sq
        join public.sessoes as s on s.id = sq.sessao_id
        where s.user_id = v_user_id
          and sq.respondida_em >= public.inicio_semana_atual();

        if v_usadas >= v_limite then
            raise exception 'Você atingiu o limite de questões desta semana.' using errcode = '53400';
        end if;
    end if;

    if not exists (
        select 1
        from jsonb_array_elements(v_alternativas) as alternativa
        where upper(trim(coalesce(alternativa->>'key', alternativa->>'letra'))) = v_resposta::text
    ) then
        raise exception 'Alternativa inválida.' using errcode = '22023';
    end if;

    if v_exibida_em is null then
        v_exibida_em := v_now;
    end if;

    v_tempo_ms := least(
        2147483647::numeric,
        greatest(0, floor(extract(epoch from (v_now - v_exibida_em)) * 1000))
    )::integer;
    v_tempo_valido := v_tempo_ms::bigint <= 3000::bigint * v_t_ref;
    v_acertou := v_status_gabarito = 'anulada'
        or upper(trim(v_resposta)) = upper(trim(v_gabarito));

    if v_acertou then
        select sq.sequencia, sq.correta
        into v_ultima_sequencia, v_ultima_correta
        from public.sessao_questoes as sq
        where sq.sessao_id = p_sessao_id and sq.respondida_em is not null
        order by sq.respondida_em desc, sq.ordem desc
        limit 1;

        v_sequencia := case
            when coalesce(v_ultima_correta, false) then coalesce(v_ultima_sequencia, 0) + 1
            else 1
        end;

        insert into public.questoes_pontuadas (user_id, questao_id, primeira_sessao_id)
        values (v_user_id, p_questao_id, p_sessao_id)
        on conflict (user_id, questao_id) do nothing;
        get diagnostics v_linhas_inseridas = row_count;
        v_pontua_ranking := v_linhas_inseridas = 1;
    end if;

    select
        p.pontos_base,
        p.bonus_tempo,
        p.mult_sequencia,
        p.pontos
    into
        v_pontos_base,
        v_bonus_tempo,
        v_mult_sequencia,
        v_pontos
    from public.calcular_pontos(
        v_acertou,
        v_peso,
        v_tempo_ms,
        v_t_ref,
        v_sequencia,
        v_formula
    ) as p;

    if not v_pontua_ranking then
        v_pontos_base := 0;
        v_pontos := 0;
    end if;
    update public.sessao_questoes
    set resposta = v_resposta,
        correta = v_acertou,
        respondida_at = v_now,
        respondida_em = v_now,
        tempo_servidor_ms = v_tempo_ms,
        tempo_valido = v_tempo_valido,
        tempo_ativo_segundos = coalesce(p_tempo_ativo_segundos, tempo_ativo_segundos),
        sequencia = v_sequencia,
        pontos_base = v_pontos_base,
        bonus_tempo = v_bonus_tempo,
        mult_sequencia = v_mult_sequencia,
        pontos = v_pontos,
        pontua_ranking = v_pontua_ranking,
        formula_versao = v_formula
    where sessao_id = p_sessao_id and questao_id = p_questao_id;

    update public.sessoes
    set acertos = (
            select count(*)::smallint
            from public.sessao_questoes
            where sessao_id = p_sessao_id and correta is true
        ),
        pontos_total = (
            select coalesce(sum(pontos), 0)
            from public.sessao_questoes
            where sessao_id = p_sessao_id
        ),
        tempo_ativo_segundos = greatest(
            tempo_ativo_segundos,
            coalesce(p_tempo_ativo_segundos, 0)
        ),
        ultima_atividade_em = v_now
    where id = p_sessao_id;

    if v_mostrar_gabarito_agora then
        return jsonb_build_object(
            'acertou', v_acertou,
            'anulada', v_status_gabarito = 'anulada',
            'gabarito', case when v_status_gabarito = 'anulada' then null else v_gabarito end,
            'justificativa', v_justificativa,
            'justificativa_alternativas', v_justificativa_alternativas,
            'finalizada', false
        );
    end if;

    return jsonb_build_object(
        'acertou', v_acertou,
        'anulada', v_status_gabarito = 'anulada',
        'finalizada', false
    );
end;
$$;
