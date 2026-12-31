'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';
import { imagemSchema } from '@/schema/imagem';
import { opcoesDeCargo } from '@/lib/cargos';
import { opcoesSimuladoSchema, type TipoSimulado } from '@/schema/simulado';
import type { Idioma } from '@/schema/prova-completa';
import { COTA_QUERY_KEY } from '@/hooks/use-cota';

const alternativaSchema = z.object({
  key: z.string(),
  texto: z.string(),
});

const resultadoSchema = z.object({
  acertou: z.boolean(),
  anulada: z.boolean(),
  gabarito: z.string().nullable().optional(),
  justificativa: z.string().nullable().optional(),
  justificativa_alternativas: z.unknown().nullable().optional(),
});

const textoBaseSchema = z.object({
  titulo: z.string().nullable(),
  conteudo: z.string(),
  fonte: z.string().nullable(),
  imagens: z.array(imagemSchema).default([]),
});

const questaoSessaoSchema = z.object({
  id: z.string().uuid(),
  ordem: z.number().int(),
  enunciado: z.string(),
  texto_base: textoBaseSchema.nullable().optional(),
  imagens: z.array(imagemSchema).default([]),
  alternativas: z.array(alternativaSchema),
  materia: z.string(),
  banca: z.string().nullable(),
  ano: z.number().int().nullable(),
  cargo: z.string().nullable(),
  estado_prova: z.string().nullable(),
  anulada: z.boolean(),
  resposta: z.string().nullable(),
  resultado: resultadoSchema.nullable(),
});

const sessaoSchema = z.object({
  sessao_id: z.string().uuid(),
  status: z.enum(['em_andamento', 'finalizado', 'abandonado']),
  modo: z.string().default('simulado'),
  prazo_fim: z.string().nullable().optional(),
  agora_servidor: z.string().optional(),
  total_questoes: z.number().int(),
  acertos: z.number().int(),
  started_at: z.string(),
  tempo_ativo_segundos: z.number().int(),
  filtros: z.object({
    banca_ids: z.array(z.number()).optional(),
    materia_ids: z.array(z.number()).optional(),
    mostrar_gabarito_agora: z.boolean().optional(),
  }).optional().default({}),
  questoes: z.array(questaoSessaoSchema),
});

const novaSessaoSchema = z.object({
  sessao_id: z.string().uuid(),
  total_questoes: z.number().int(),
});

const respostaSchema = resultadoSchema.extend({
  finalizada: z.boolean(),
});

export type QuestaoSessao = z.infer<typeof questaoSessaoSchema>;
export type ResultadoResposta = z.infer<typeof respostaSchema>;

export function useOpcoesSimulado(tipo: TipoSimulado | null) {
  const supabase = createClient();

  return useQuery({
    queryKey: ['opcoes-simulado', tipo],
    enabled: tipo !== null,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('listar_opcoes_simulado', { p_categoria: tipo ?? '' });
      if (error) throw error;
      const opcoes = opcoesSimuladoSchema.parse(data);

      return {
        bancas: opcoes.bancas,
        materias: opcoes.materias,
        cargos: opcoesDeCargo(opcoes.corporacoes),
        vestibulares: opcoes.vestibulares.map((sigla) => ({ id: sigla, nome: `Vestibular ${sigla}` })),
        exames: opcoes.exames,
        anos: opcoes.anos.map((ano) => ({ id: String(ano), nome: String(ano) })),
        escolaridades: opcoes.escolaridades.map((nivel) => ({ id: nivel, nome: nivel.replace('nível', 'Nível') })),
      };
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useIniciarSessao() {
  const supabase = createClient();

  return useMutation({
    mutationFn: async (input: {
      tipo: TipoSimulado;
      totalQuestoes: number;
      exames: string[];
      idioma?: Idioma;
      bancaIds: number[];
      materiaIds: number[];
      vestibulares: string[];
      cargos: string[];
      anos: number[];
      escolaridades: string[];
      mostrarGabaritoAgora?: boolean;
    }) => {
      const { data, error } = await supabase.rpc('iniciar_sessao', {
        p_total_questoes: input.totalQuestoes,
        p_categoria: input.tipo,
        p_exames: input.exames.length > 0 ? input.exames : undefined,
        p_idioma: input.idioma,
        p_banca_ids: input.bancaIds.length > 0 ? input.bancaIds : undefined,
        p_materia_ids: input.materiaIds.length > 0 ? input.materiaIds : undefined,
        p_vestibulares: input.vestibulares.length > 0 ? input.vestibulares : undefined,
        p_cargos: input.cargos.length > 0 ? input.cargos : undefined,
        p_anos: input.anos.length > 0 ? input.anos : undefined,
        p_escolaridades: input.escolaridades.length > 0 ? input.escolaridades : undefined,
        p_mostrar_gabarito_agora: input.mostrarGabaritoAgora ?? true,
      });

      if (error) throw error;
      return novaSessaoSchema.parse(data);
    },
  });
}

export function useSessaoQuiz(sessaoId: string) {
  const supabase = createClient();

  return useQuery({
    queryKey: ['sessao-quiz', sessaoId],
    enabled: Boolean(sessaoId),
    queryFn: async () => {
      const { data, error } = await supabase.rpc('carregar_sessao', {
        p_sessao_id: sessaoId,
      });

      if (error) throw error;
      return sessaoSchema.parse(data);
    },
    refetchOnWindowFocus: false,
  });
}

export function useResponderQuestao(sessaoId: string) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      questaoId: string;
      resposta: string;
      tempoAtivoSegundos: number;
    }) => {
      const { data, error } = await supabase.rpc('responder_questao', {
        p_sessao_id: sessaoId,
        p_questao_id: input.questaoId,
        p_resposta: input.resposta,
        p_tempo_ativo_segundos: input.tempoAtivoSegundos,
      });

      if (error) throw error;
      return respostaSchema.parse(data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['sessao-quiz', sessaoId] });
      await queryClient.invalidateQueries({ queryKey: COTA_QUERY_KEY });
    },
  });
}

export function useRegistrarTempoAtivo(sessaoId: string) {
  const supabase = createClient();

  return useMutation({
    mutationFn: async (tempoAtivoSegundos: number) => {
      const { data, error } = await supabase.rpc('registrar_tempo_ativo', {
        p_sessao_id: sessaoId,
        p_tempo_ativo_segundos: tempoAtivoSegundos,
      });

      if (error) throw error;
      return data;
    },
  });
}

export function useFinalizarSessao(sessaoId: string) {
  const supabase = createClient();

  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('finalizar_sessao', {
        p_sessao_id: sessaoId,
      });

      if (error) throw error;
      return data;
    },
  });
}
