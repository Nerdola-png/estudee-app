-- Novo simulado em etapas (26/12): o usuário escolhe concurso, vestibular, ENEM ou exame nacional
-- e os filtros, o sorteio e as provas completas ficam limitados à escolha.

create function public.categoria_questao(p_foco public.foco_questao, p_cargo_id smallint)
returns text language sql stable set search_path to '' as $$
  select case
    when p_foco = 'concurso' then 'concurso'
    when p_foco <> 'vestibular' then 'exame'
    when exists (select 1 from public.cargos where id = p_cargo_id and slug = 'enem') then 'enem'
    else 'vestibular'
  end
$$;
revoke all on function public.categoria_questao(public.foco_questao, smallint) from public, anon;

create function public.listar_opcoes_simulado(p_categoria text)
returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  return (
    with q as (
      select id, banca_id, materia_id, cargo_id, foco from public.questoes
      where ativo and public.categoria_questao(foco, cargo_id) = p_categoria
    )
    select jsonb_build_object(
      'total', (select count(*) from q),
      'bancas', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'nome', b.nome) order by b.nome)
        from public.bancas as b where b.id in (select banca_id from q)), '[]'::jsonb),
      'materias', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'nome', m.nome) order by m.nome)
        from public.materias as m where m.id in (select materia_id from q)), '[]'::jsonb),
      'vestibulares', coalesce((select jsonb_agg(distinct c.instituicao)
        from public.cargos as c where c.instituicao is not null and c.id in (select cargo_id from q)), '[]'::jsonb),
      'corporacoes', coalesce((select jsonb_agg(to_jsonb(t) order by t.corporacao, t.estado) from (
        select distinct c.corporacao, p.estado
        from public.cargos as c
        join public.provas as p on p.cargo_id = c.id
        join public.prova_questoes as pq on pq.prova_id = p.id
        where c.corporacao is not null and pq.questao_id in (select id from q)
      ) as t), '[]'::jsonb),
      -- o nome do exame é o do cargo das questões (OAB, Exame Nacional da Magistratura…)
      'exames', case when p_categoria = 'exame' then coalesce((
        select jsonb_agg(jsonb_build_object('id', t.foco, 'nome', t.nome) order by t.nome) from (
          select q.foco::text as foco, coalesce(min(c.nome), upper(q.foco::text)) as nome
          from q left join public.cargos as c on c.id = q.cargo_id group by q.foco
        ) as t), '[]'::jsonb) else '[]'::jsonb end
    )
  );
end;
$$;
revoke all on function public.listar_opcoes_simulado(text) from public, anon;
grant execute on function public.listar_opcoes_simulado(text) to authenticated, service_role;

-- Parâmetros novos têm valor padrão: o site já publicado continua chamando como antes.
drop function public.iniciar_sessao(integer, smallint[], smallint[], boolean, text[], text[]);

create function public.iniciar_sessao(
  p_total_questoes integer,
  p_banca_ids smallint[] default null,
  p_materia_ids smallint[] default null,
  p_mostrar_gabarito_agora boolean default true,
  p_vestibulares text[] default null,
  p_cargos text[] default null,
  p_categoria text default null,
  p_exames text[] default null,
  p_idioma text default null
)
returns jsonb language plpgsql security definer set search_path to '' as $$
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

    if p_categoria is not null and p_categoria not in ('concurso', 'vestibular', 'enem', 'exame') then
        raise exception 'Tipo de simulado inválido.' using errcode = '22023';
    end if;

    if p_idioma is not null and p_idioma not in ('ingles', 'espanhol') then
        raise exception 'Língua estrangeira inválida.' using errcode = '22023';
    end if;

    if coalesce(cardinality(p_banca_ids), 0) > 0 and exists (
        select 1 from unnest(p_banca_ids) as banca_id
        where not exists (select 1 from public.bancas where id = banca_id)
    ) then
        raise exception 'Uma ou mais bancas são inválidas.' using errcode = '22023';
    end if;

    if coalesce(cardinality(p_materia_ids), 0) > 0 and exists (
        select 1 from unnest(p_materia_ids) as materia_id
        where not exists (select 1 from public.materias where id = materia_id)
    ) then
        raise exception 'Uma ou mais matérias são inválidas.' using errcode = '22023';
    end if;

    if coalesce(cardinality(p_vestibulares), 0) > 0 and exists (
        select 1 from unnest(p_vestibulares) as sigla
        where not exists (select 1 from public.cargos where instituicao = sigla)
    ) then
        raise exception 'Um ou mais vestibulares são inválidos.' using errcode = '22023';
    end if;

    if coalesce(cardinality(p_cargos), 0) > 0 and exists (
        select 1 from unnest(p_cargos) as item
        where not exists (select 1 from public.cargos where corporacao = split_part(item, '|', 1))
    ) then
        raise exception 'Um ou mais cargos são inválidos.' using errcode = '22023';
    end if;

    select count(*) into v_total_elegivel
    from public.questoes as q
    where q.ativo
      and (p_categoria is null or public.categoria_questao(q.foco, q.cargo_id) = p_categoria)
      and (coalesce(cardinality(p_exames), 0) = 0 or q.foco::text = any(p_exames))
      and (p_idioma is null or q.idioma is null or q.idioma = p_idioma)
      and (coalesce(cardinality(p_banca_ids), 0) = 0 or q.banca_id = any(p_banca_ids))
      and (coalesce(cardinality(p_materia_ids), 0) = 0 or q.materia_id = any(p_materia_ids))
      and (coalesce(cardinality(p_vestibulares), 0) = 0 or q.cargo_id in (
        select c.id from public.cargos as c where c.instituicao = any(p_vestibulares)
      ))
      and (coalesce(cardinality(p_cargos), 0) = 0 or q.id in (
        select pq.questao_id
        from public.prova_questoes as pq
        join public.provas as p on p.id = pq.prova_id
        join public.cargos as cg on cg.id = p.cargo_id
        where cg.corporacao = any(p_cargos) or cg.corporacao || '|' || p.estado = any(p_cargos)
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
            'cargos', coalesce(to_jsonb(p_cargos), '[]'::jsonb),
            'categoria', p_categoria,
            'exames', coalesce(to_jsonb(p_exames), '[]'::jsonb),
            'idioma', p_idioma,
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
                select 1 from public.questoes_pontuadas as qp
                where qp.user_id = v_user_id and qp.questao_id = q.id
            ) as ja_pontuada,
            random() as sorteio
        from public.questoes as q
        where q.ativo
      and (p_categoria is null or public.categoria_questao(q.foco, q.cargo_id) = p_categoria)
      and (coalesce(cardinality(p_exames), 0) = 0 or q.foco::text = any(p_exames))
      and (p_idioma is null or q.idioma is null or q.idioma = p_idioma)
      and (coalesce(cardinality(p_banca_ids), 0) = 0 or q.banca_id = any(p_banca_ids))
      and (coalesce(cardinality(p_materia_ids), 0) = 0 or q.materia_id = any(p_materia_ids))
      and (coalesce(cardinality(p_vestibulares), 0) = 0 or q.cargo_id in (
        select c.id from public.cargos as c where c.instituicao = any(p_vestibulares)
      ))
      and (coalesce(cardinality(p_cargos), 0) = 0 or q.id in (
        select pq.questao_id
        from public.prova_questoes as pq
        join public.provas as p on p.id = pq.prova_id
        join public.cargos as cg on cg.id = p.cargo_id
        where cg.corporacao = any(p_cargos) or cg.corporacao || '|' || p.estado = any(p_cargos)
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
        select id, row_number() over (order by ja_pontuada, sorteio)::smallint as ordem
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

    return jsonb_build_object('sessao_id', v_sessao_id, 'total_questoes', v_total_inserido);
end;
$$;
revoke all on function public.iniciar_sessao(integer, smallint[], smallint[], boolean, text[], text[], text, text[], text) from public, anon;
grant execute on function public.iniciar_sessao(integer, smallint[], smallint[], boolean, text[], text[], text, text[], text) to authenticated, service_role;

-- mesma função de antes, agora dizendo a categoria de cada prova
create or replace function public.listar_provas_completas()
returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object('id', p.id, 'nome', p.nome, 'banca', b.nome, 'ano', p.ano, 'estado', p.estado,
        'total_questoes', p.total_questoes, 'duracao_minutos', p.total_questoes * 3, 'idiomas', c.ingles > 0,
        'categoria', c.categoria)
      order by b.nome, p.ano desc, p.nome)
    from public.provas as p
    left join public.bancas as b on b.id = p.banca_id
    cross join lateral (
      select count(*) filter (where q.idioma is null) as comuns,
             count(*) filter (where q.idioma = 'ingles') as ingles,
             count(*) filter (where q.idioma = 'espanhol') as espanhol,
             min(public.categoria_questao(q.foco, q.cargo_id)) as categoria
      from public.prova_questoes as pq
      join public.questoes as q on q.id = pq.questao_id
      where pq.prova_id = p.id and q.ativo
    ) as c
    where p.total_questoes > 0 and c.comuns + c.ingles = p.total_questoes and c.ingles = c.espanhol
  ), '[]'::jsonb);
end;
$$;
