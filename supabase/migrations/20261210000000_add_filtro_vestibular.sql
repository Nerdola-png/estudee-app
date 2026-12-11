-- Migration: identifica a universidade de cada vestibular e permite filtrar por ela
-- Date: 2026-12-10
--   * cargos.instituicao: sigla da universidade (ex.: UnB, UFV, UFRGS);
--     preenchida automaticamente para cargos "Vestibular <SIGLA> ...";
--   * listar_vestibulares(): siglas que têm questões ativas;
--   * iniciar_sessao ganha p_vestibulares;
--   * carregar_sessao, obter_revisao e obter_resultado mostram "Vestibular <SIGLA>".

-- 1. Coluna e preenchimento automático
ALTER TABLE public.cargos ADD COLUMN IF NOT EXISTS instituicao text;

CREATE OR REPLACE FUNCTION public.preencher_instituicao_vestibular()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    IF NEW.instituicao IS NULL THEN
        NEW.instituicao := (regexp_match(NEW.nome, '^\s*vestibular\s+(?:d[aeo]\s+)?([^\s,()–—-]+)', 'i'))[1];
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.preencher_instituicao_vestibular() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS cargos_instituicao_vestibular ON public.cargos;
CREATE TRIGGER cargos_instituicao_vestibular
    BEFORE INSERT OR UPDATE OF nome, instituicao ON public.cargos
    FOR EACH ROW EXECUTE FUNCTION public.preencher_instituicao_vestibular();

-- Dispara o gatilho nos cargos já cadastrados
UPDATE public.cargos SET nome = nome WHERE nome ILIKE 'vestibular %';

-- 2. Vestibulares disponíveis para o filtro
CREATE OR REPLACE FUNCTION public.listar_vestibulares()
RETURNS text[]
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Autenticação necessária.' USING ERRCODE = '28000';
    END IF;

    RETURN ARRAY(
        SELECT DISTINCT c.instituicao
        FROM public.cargos AS c
        WHERE c.instituicao IS NOT NULL
          AND EXISTS (SELECT 1 FROM public.questoes AS q WHERE q.cargo_id = c.id AND q.ativo)
        ORDER BY c.instituicao
    );
END;
$$;

REVOKE ALL ON FUNCTION public.listar_vestibulares() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.listar_vestibulares() TO authenticated;

-- 3. iniciar_sessao com o filtro de vestibular. A assinatura antiga é removida:
--    o PostgREST não pode ter duas assinaturas da mesma RPC.
DROP FUNCTION IF EXISTS public.iniciar_sessao(integer, smallint[], smallint[], boolean);

CREATE OR REPLACE FUNCTION public.iniciar_sessao(
    p_total_questoes integer,
    p_banca_ids smallint[] DEFAULT NULL,
    p_materia_ids smallint[] DEFAULT NULL,
    p_mostrar_gabarito_agora boolean DEFAULT true,
    p_vestibulares text[] DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_plano text;
    v_tamanhos integer[];
    v_sessao_id uuid;
    v_total_elegivel integer;
    v_total_inserido integer;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Autenticação necessária.' USING ERRCODE = '28000';
    END IF;

    v_plano := public.plano_atual_usuario();
    SELECT tamanhos_permitidos INTO v_tamanhos
    FROM public.planos_config
    WHERE plano = v_plano;

    IF p_total_questoes IS NULL OR NOT (p_total_questoes = ANY(v_tamanhos)) THEN
        RAISE EXCEPTION 'Esse tamanho de simulado não está disponível no seu plano.' USING ERRCODE = '22023';
    END IF;

    IF COALESCE(cardinality(p_banca_ids), 0) > 0 AND EXISTS (
        SELECT 1
        FROM unnest(p_banca_ids) AS banca_id
        WHERE NOT EXISTS (SELECT 1 FROM public.bancas WHERE id = banca_id)
    ) THEN
        RAISE EXCEPTION 'Uma ou mais bancas são inválidas.' USING ERRCODE = '22023';
    END IF;

    IF COALESCE(cardinality(p_materia_ids), 0) > 0 AND EXISTS (
        SELECT 1
        FROM unnest(p_materia_ids) AS materia_id
        WHERE NOT EXISTS (SELECT 1 FROM public.materias WHERE id = materia_id)
    ) THEN
        RAISE EXCEPTION 'Uma ou mais matérias são inválidas.' USING ERRCODE = '22023';
    END IF;

    IF COALESCE(cardinality(p_vestibulares), 0) > 0 AND EXISTS (
        SELECT 1
        FROM unnest(p_vestibulares) AS sigla
        WHERE NOT EXISTS (SELECT 1 FROM public.cargos WHERE instituicao = sigla)
    ) THEN
        RAISE EXCEPTION 'Um ou mais vestibulares são inválidos.' USING ERRCODE = '22023';
    END IF;

    SELECT COUNT(*) INTO v_total_elegivel
    FROM public.questoes AS q
    WHERE q.ativo
      AND (COALESCE(cardinality(p_banca_ids), 0) = 0 OR q.banca_id = ANY(p_banca_ids))
      AND (COALESCE(cardinality(p_materia_ids), 0) = 0 OR q.materia_id = ANY(p_materia_ids))
      AND (COALESCE(cardinality(p_vestibulares), 0) = 0 OR q.cargo_id IN (
        SELECT c.id FROM public.cargos AS c WHERE c.instituicao = ANY(p_vestibulares)
      ))
      AND (
        q.status_gabarito = 'anulada'
        OR EXISTS (
          SELECT 1
          FROM jsonb_array_elements(q.alternativas) AS alternativa
          WHERE upper(trim(COALESCE(alternativa->>'key', alternativa->>'letra'))) = upper(trim(q.gabarito))
        )
      );

    IF v_total_elegivel < p_total_questoes THEN
        RAISE EXCEPTION 'Há apenas % questões elegíveis para esses filtros; reduza o tamanho do simulado.',
            v_total_elegivel USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO public.sessoes (user_id, modo, filtros, total_questoes, ultima_atividade_em)
    VALUES (
        v_user_id,
        'simulado',
        jsonb_build_object(
            'banca_ids', COALESCE(to_jsonb(p_banca_ids), '[]'::jsonb),
            'materia_ids', COALESCE(to_jsonb(p_materia_ids), '[]'::jsonb),
            'vestibulares', COALESCE(to_jsonb(p_vestibulares), '[]'::jsonb),
            'mostrar_gabarito_agora', COALESCE(p_mostrar_gabarito_agora, true)
        ),
        p_total_questoes,
        clock_timestamp()
    )
    RETURNING id INTO v_sessao_id;

    WITH candidatas AS (
        SELECT
            q.id,
            EXISTS (
                SELECT 1
                FROM public.questoes_pontuadas AS qp
                WHERE qp.user_id = v_user_id
                  AND qp.questao_id = q.id
            ) AS ja_pontuada,
            random() AS sorteio
        FROM public.questoes AS q
        WHERE q.ativo
          AND (COALESCE(cardinality(p_banca_ids), 0) = 0 OR q.banca_id = ANY(p_banca_ids))
          AND (COALESCE(cardinality(p_materia_ids), 0) = 0 OR q.materia_id = ANY(p_materia_ids))
          AND (COALESCE(cardinality(p_vestibulares), 0) = 0 OR q.cargo_id IN (
            SELECT c.id FROM public.cargos AS c WHERE c.instituicao = ANY(p_vestibulares)
          ))
          AND (
            q.status_gabarito = 'anulada'
            OR EXISTS (
              SELECT 1
              FROM jsonb_array_elements(q.alternativas) AS alternativa
              WHERE upper(trim(COALESCE(alternativa->>'key', alternativa->>'letra'))) = upper(trim(q.gabarito))
            )
          )
    ), selecionadas AS (
        SELECT
            id,
            row_number() OVER (ORDER BY ja_pontuada, sorteio)::smallint AS ordem
        FROM candidatas
        ORDER BY ja_pontuada, sorteio
        LIMIT p_total_questoes
    )
    INSERT INTO public.sessao_questoes (sessao_id, questao_id, ordem)
    SELECT v_sessao_id, selecionadas.id, selecionadas.ordem
    FROM selecionadas;

    GET DIAGNOSTICS v_total_inserido = ROW_COUNT;

    IF v_total_inserido <> p_total_questoes THEN
        RAISE EXCEPTION 'Não foi possível montar o simulado completo. Tente novamente.' USING ERRCODE = 'P0002';
    END IF;

    RETURN jsonb_build_object(
        'sessao_id', v_sessao_id,
        'total_questoes', v_total_inserido
    );
END;
$$;

REVOKE ALL ON FUNCTION public.iniciar_sessao(integer, smallint[], smallint[], boolean, text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.iniciar_sessao(integer, smallint[], smallint[], boolean, text[]) TO authenticated;

-- 4. Identificação "Vestibular <SIGLA>" nas telas: troca só o campo `cargo`
--    nas três RPCs de leitura (CREATE OR REPLACE preserva os grants).
DO $$
DECLARE
    v_nome text;
    v_definicao text;
    v_antigo text := '''cargo'', c.nome,';
    v_novo text := '''cargo'', COALESCE(''Vestibular '' || c.instituicao, c.nome),';
BEGIN
    FOREACH v_nome IN ARRAY ARRAY['carregar_sessao', 'obter_revisao', 'obter_resultado'] LOOP
        SELECT pg_get_functiondef(p.oid) INTO v_definicao
        FROM pg_proc AS p
        WHERE p.pronamespace = 'public'::regnamespace AND p.proname = v_nome;

        IF position(v_antigo IN v_definicao) = 0 THEN
            RAISE EXCEPTION 'Campo cargo não encontrado em %', v_nome;
        END IF;

        EXECUTE replace(v_definicao, v_antigo, v_novo);
    END LOOP;
END;
$$;
