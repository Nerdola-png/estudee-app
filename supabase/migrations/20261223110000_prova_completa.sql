-- Prova completa: simulado com todas as questões de uma prova, cronômetro regressivo (só avisa),
-- gabarito só no fim, exclusivo dos planos pagos e fora da cota semanal.

-- 1. Duração oficial (do edital) e vínculo da sessão com a prova.
alter table public.provas
  add column duracao_minutos smallint check (duracao_minutos is null or duracao_minutos between 1 and 1440);

alter table public.sessoes
  add column prova_id uuid references public.provas (id) on delete set null,
  add column prazo_fim timestamptz;

alter table public.sessao_questoes
  add column fora_do_tempo boolean not null default false;

-- 2. Provas disponíveis: duração preenchida e todas as questões previstas ativas.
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
        select count(*) from public.questoes as q where q.prova_id = p.id and q.ativo
      ) = p.total_questoes
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.listar_provas_completas() from public, anon;
grant execute on function public.listar_provas_completas() to authenticated;

-- 3. Início da prova completa (planos pagos). Não consome a cota semanal.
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
  from public.questoes as q
  where q.prova_id = p_prova_id and q.ativo;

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
  select v_sessao_id, q.id, (row_number() over (order by q.numero, q.codigo))::smallint
  from public.questoes as q
  where q.prova_id = p_prova_id and q.ativo;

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

-- 4. Cota semanal ignora a prova completa.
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
    and s.modo <> 'prova_completa'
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

-- 5. iniciar_sessao: mesma regra, contando só simulados comuns.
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
          and s.modo <> 'prova_completa'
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

-- 6. responder_questao: prova completa não consome nem sofre a cota; marca resposta fora do tempo.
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

    -- Cota semanal (a prova completa fica de fora).
    if v_sessao.modo <> 'prova_completa' then
        select pc.limite_semanal into v_limite
        from public.planos_config as pc
        where pc.plano = public.plano_atual_usuario();

        if v_limite is not null then
            select count(*)::integer into v_usadas
            from public.sessao_questoes as sq
            join public.sessoes as s on s.id = sq.sessao_id
            where s.user_id = v_user_id
              and s.modo <> 'prova_completa'
              and sq.respondida_em >= public.inicio_semana_atual();

            if v_usadas >= v_limite then
                raise exception 'Você atingiu o limite de questões desta semana.' using errcode = '53400';
            end if;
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
        formula_versao = v_formula,
        fora_do_tempo = (v_sessao.prazo_fim is not null and v_now > v_sessao.prazo_fim)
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

-- 7. carregar_sessao devolve modo, prazo e a hora do servidor (para o cronômetro).
create or replace function public.carregar_sessao(p_sessao_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user_id uuid := auth.uid();
    v_sessao public.sessoes%rowtype;
    v_questoes jsonb;
    v_mostrar_gabarito_agora boolean;
begin
    if v_user_id is null then
        raise exception 'Autenticação necessária.' using errcode = '28000';
    end if;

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

    if v_sessao.status = 'em_andamento' then
        update public.sessoes
        set ultima_atividade_em = clock_timestamp()
        where id = p_sessao_id;

        update public.sessao_questoes
        set exibida_em = clock_timestamp()
        where sessao_id = p_sessao_id
          and questao_id = (
            select questao_id
            from public.sessao_questoes
            where sessao_id = p_sessao_id and resposta is null
            order by ordem
            limit 1
          );
    end if;

    select coalesce(
        jsonb_agg(
            jsonb_build_object(
                'id', q.id,
                'ordem', sq.ordem,
                'enunciado', q.enunciado,
                'imagens', q.imagens,
                'texto_base', case
                    when tb.id is null then null
                    else jsonb_build_object(
                        'titulo', tb.titulo,
                        'conteudo', tb.conteudo,
                        'fonte', tb.fonte,
                        'imagens', tb.imagens
                    )
                end,
                'alternativas', q.alternativas,
                'materia', m.nome,
                'banca', b.nome,
                'ano', q.ano,
                'cargo', coalesce('Vestibular ' || c.instituicao, c.nome),
                'estado_prova', q.estado_prova,
                'anulada', q.status_gabarito = 'anulada',
                'resposta', sq.resposta,
                'resultado', case
                    when sq.resposta is null then null
                    when not v_mostrar_gabarito_agora then jsonb_build_object(
                        'acertou', sq.correta,
                        'anulada', q.status_gabarito = 'anulada'
                    )
                    else jsonb_build_object(
                        'acertou', sq.correta,
                        'anulada', q.status_gabarito = 'anulada',
                        'gabarito', case when q.status_gabarito = 'anulada' then null else q.gabarito end,
                        'justificativa', q.justificativa,
                        'justificativa_alternativas', q.justificativa_alternativas
                    )
                end
            ) order by sq.ordem
        ),
        '[]'::jsonb
    ) into v_questoes
    from public.sessao_questoes as sq
    join public.questoes as q on q.id = sq.questao_id
    join public.materias as m on m.id = q.materia_id
    left join public.bancas as b on b.id = q.banca_id
    left join public.cargos as c on c.id = q.cargo_id
    left join public.textos_base as tb on tb.id = q.texto_base_id
    where sq.sessao_id = p_sessao_id;

    return jsonb_build_object(
        'sessao_id', v_sessao.id,
        'status', v_sessao.status,
        'modo', v_sessao.modo,
        'prazo_fim', v_sessao.prazo_fim,
        'agora_servidor', clock_timestamp(),
        'total_questoes', v_sessao.total_questoes,
        'acertos', coalesce(v_sessao.acertos, 0),
        'started_at', v_sessao.started_at,
        'tempo_ativo_segundos', v_sessao.tempo_ativo_segundos,
        'filtros', v_sessao.filtros,
        'questoes', v_questoes
    );
end;
$$;

-- 8. obter_resultado informa o modo e quantas respostas vieram depois do prazo.
create or replace function public.obter_resultado(p_sessao_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user_id uuid := auth.uid();
    v_sessao public.sessoes%rowtype;
    v_materias jsonb;
    v_questoes_respondidas integer;
    v_fora_do_tempo integer;
    v_tempo_medio numeric;
    v_questoes jsonb;
begin
    if v_user_id is null then
        raise exception 'Autenticação necessária.' using errcode = '28000';
    end if;

    select * into v_sessao
    from public.sessoes
    where id = p_sessao_id and user_id = v_user_id and status = 'finalizado';

    if not found then
        raise exception 'Resultado não disponível para esta sessão.' using errcode = 'P0002';
    end if;

    select count(*)::integer,
           count(*) filter (where fora_do_tempo)::integer,
           coalesce(avg(tempo_servidor_ms), 0)
    into v_questoes_respondidas, v_fora_do_tempo, v_tempo_medio
    from public.sessao_questoes
    where sessao_id = p_sessao_id and resposta is not null;

    select coalesce(
        jsonb_agg(
            jsonb_build_object(
                'materia', dados.materia,
                'acertos', dados.acertos,
                'total', dados.total,
                'percentual', round(100.0 * dados.acertos / nullif(dados.total, 0)),
                'tempo_medio_segundos', round(dados.tempo_medio_ms / 1000.0, 1)
            )
            order by 100.0 * dados.acertos / nullif(dados.total, 0), dados.materia
        ),
        '[]'::jsonb
    ) into v_materias
    from (
        select
          m.nome as materia,
          count(*) filter (where sq.correta is true)::integer as acertos,
          count(*)::integer as total,
          coalesce(avg(sq.tempo_servidor_ms), 0) as tempo_medio_ms
        from public.sessao_questoes as sq
        join public.questoes as q on q.id = sq.questao_id
        join public.materias as m on m.id = q.materia_id
        where sq.sessao_id = p_sessao_id and sq.resposta is not null
        group by m.id, m.nome
    ) as dados;

    select coalesce((
        select jsonb_agg(jsonb_build_object(
            'id', q.id,
            'ordem', sq.ordem,
            'enunciado', q.enunciado,
            'materia', m.nome,
            'banca', b.nome,
            'ano', q.ano,
            'cargo', coalesce('Vestibular ' || c.instituicao, c.nome),
            'estado_prova', q.estado_prova,
            'anulada', q.status_gabarito = 'anulada',
            'resposta_usuario', sq.resposta,
            'acertou', sq.correta,
            'gabarito', case when q.status_gabarito = 'anulada' then null else q.gabarito end,
            'justificativa', q.justificativa
        ) order by sq.ordem)
        from public.sessao_questoes as sq
        join public.questoes as q on q.id = sq.questao_id
        join public.materias as m on m.id = q.materia_id
        left join public.bancas as b on b.id = q.banca_id
        left join public.cargos as c on c.id = q.cargo_id
        where sq.sessao_id = p_sessao_id and sq.resposta is not null
    ), '[]'::jsonb) into v_questoes;

    return jsonb_build_object(
        'sessao_id', v_sessao.id,
        'status', v_sessao.status,
        'modo', v_sessao.modo,
        'total_questoes', v_sessao.total_questoes,
        'questoes_respondidas', v_questoes_respondidas,
        'questoes_fora_do_tempo', v_fora_do_tempo,
        'acertos', coalesce(v_sessao.acertos, 0),
        'pontos_total', v_sessao.pontos_total,
        'media_pontos_por_questao', round(v_sessao.pontos_total / nullif(v_sessao.total_questoes, 0), 2),
        'tempo_ativo_segundos', v_sessao.tempo_ativo_segundos,
        'tempo_medio_questao_segundos', round(v_tempo_medio / 1000.0, 1),
        'materias', v_materias,
        'questoes', v_questoes
    );
end;
$$;
