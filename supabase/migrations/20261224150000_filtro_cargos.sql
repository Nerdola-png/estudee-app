-- Filtro de simulado por cargo, agrupado por corporação ou órgão (polícias e jurídicos) e estado.

alter table public.cargos add column corporacao text;

-- A ordem importa: "Polícia Federal" antes de "Delegado de Polícia"; Ministério Público antes das polícias.
create function public.classificar_corporacao(p_nome text)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_nome ~* '(\mMPU\M|minist[eé]rio p[uú]blico|ministerial|promotor)' then 'Ministério Público'
    when p_nome ~* 'defensor' then 'Defensoria Pública'
    when p_nome ~* 'pol[ií]cia rodovi[aá]ria|policial rodovi[aá]rio' then 'Polícia Rodoviária Federal'
    when p_nome ~* 'pol[ií]cia federal' then 'Polícia Federal'
    when p_nome ~* 'pol[ií]cia penal|policial penal' then 'Polícia Penal'
    when p_nome ~* 'bombeiro' then 'Bombeiro Militar'
    when p_nome ~* 'pol[ií]cia militar|policial militar' then 'Polícia Militar'
    when p_nome ~* 'pol[ií]cia civil|delegado de pol[ií]cia|papiloscopista' then 'Polícia Civil'
    when p_nome ~* 'juiz substituto|juiz de direito|juiz federal' then 'Magistratura'
    when p_nome ~* 'judici[aá]ri|juiz leigo|oficial de justi[cç]a' then 'Tribunal de Justiça'
  end;
$$;

create function public.preencher_corporacao()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.corporacao is null and new.instituicao is null then
    new.corporacao := public.classificar_corporacao(new.nome);
  end if;
  return new;
end;
$$;

revoke all on function public.classificar_corporacao(text) from public, anon, authenticated;
revoke all on function public.preencher_corporacao() from public, anon, authenticated;
grant execute on function public.classificar_corporacao(text) to service_role;

-- O nome "zz_" faz este gatilho rodar depois do que preenche instituicao (vestibulares).
create trigger zz_cargos_corporacao before insert or update on public.cargos
for each row execute function public.preencher_corporacao();

update public.cargos set corporacao = public.classificar_corporacao(nome) where instituicao is null;

create function public.listar_corporacoes()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'Autenticação necessária.' using errcode = '28000';
  end if;
  return coalesce((
    select jsonb_agg(to_jsonb(t) order by t.corporacao, t.estado)
    from (
      select distinct c.corporacao, p.estado
      from public.cargos as c
      join public.provas as p on p.cargo_id = c.id
      join public.prova_questoes as pq on pq.prova_id = p.id
      join public.questoes as q on q.id = pq.questao_id
      where c.corporacao is not null and q.ativo
    ) as t
  ), '[]'::jsonb);
end;
$$;

revoke all on function public.listar_corporacoes() from public, anon;
grant execute on function public.listar_corporacoes() to authenticated;

-- Nenhuma RPC pode ter duas assinaturas: remove a anterior antes de recriar com p_cargos.
drop function public.iniciar_sessao(integer, smallint[], smallint[], boolean, text[]);

create or replace function public.iniciar_sessao(
  p_total_questoes integer,
  p_banca_ids smallint[] default null,
  p_materia_ids smallint[] default null,
  p_mostrar_gabarito_agora boolean default true,
  p_vestibulares text[] default null,
    p_cargos text[] default null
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

    -- Cada item é "Corporação" (todos os estados) ou "Corporação|UF".
    if coalesce(cardinality(p_cargos), 0) > 0 and exists (
        select 1 from unnest(p_cargos) as item
        where not exists (select 1 from public.cargos where corporacao = split_part(item, '|', 1))
    ) then
        raise exception 'Um ou mais cargos são inválidos.' using errcode = '22023';
    end if;

    select count(*) into v_total_elegivel
    from public.questoes as q
    where q.ativo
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

revoke all on function public.iniciar_sessao(integer, smallint[], smallint[], boolean, text[], text[]) from public, anon;
grant execute on function public.iniciar_sessao(integer, smallint[], smallint[], boolean, text[], text[]) to authenticated;
