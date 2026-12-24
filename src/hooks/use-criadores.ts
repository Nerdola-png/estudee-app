'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import {
  buscaCriadoresSchema,
  provasCriadoresSchema,
  questaoCriadoresSchema,
  reportesSchema,
  resumoCriadoresSchema,
  type FiltroBusca,
} from '@/schema/criadores';

export function useResumoCriadores() {
  const supabase = createClient();

  return useQuery({
    queryKey: ['criadores', 'resumo'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_obter_resumo');
      if (error) throw error;
      return resumoCriadoresSchema.parse(data);
    },
    refetchInterval: 30_000,
  });
}

export function useQuestaoCriadores(codigo: string | null) {
  const supabase = createClient();

  return useQuery({
    queryKey: ['criadores', 'questao', codigo],
    enabled: codigo !== null,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_obter_questao', { p_codigo: codigo ?? '' });
      if (error) throw error;
      return questaoCriadoresSchema.parse(data);
    },
  });
}

export function useDefinirQuestaoAtiva() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { questaoId: string; ativo: boolean }) => {
      const { error } = await supabase.rpc('admin_definir_questao_ativa', {
        p_questao_id: input.questaoId,
        p_ativo: input.ativo,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['criadores'] }),
  });
}

export function useReportes() {
  const supabase = createClient();

  return useQuery({
    queryKey: ['criadores', 'reportes'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_listar_reportes');
      if (error) throw error;
      return reportesSchema.parse(data);
    },
  });
}

export function useResolverReporte() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reporteId: string) => {
      const { error } = await supabase.rpc('admin_resolver_reporte', { p_reporte_id: reporteId });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['criadores'] }),
  });
}

export function useProvasCriadores() {
  const supabase = createClient();

  return useQuery({
    queryKey: ['criadores', 'provas'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_listar_provas');
      if (error) throw error;
      return provasCriadoresSchema.parse(data);
    },
    staleTime: 60_000,
  });
}

export function useBuscaQuestoes(filtro: FiltroBusca | null) {
  const supabase = createClient();

  return useQuery({
    queryKey: ['criadores', 'busca', filtro],
    enabled: filtro !== null,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_buscar_questoes', {
        p_texto: filtro?.texto.trim() || undefined,
        p_prova_id: filtro?.provaId || undefined,
        p_numero: filtro?.numero ? Number(filtro.numero) : undefined,
        p_sem_comentario: filtro?.semComentario ?? false,
      });
      if (error) throw error;
      return buscaCriadoresSchema.parse(data);
    },
  });
}

export function useSalvarComentario() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { questaoId: string; comentario: string }) => {
      const { error } = await supabase.rpc('admin_salvar_comentario', {
        p_questao_id: input.questaoId,
        p_comentario: input.comentario,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['criadores'] }),
  });
}

export function useMaterias() {
  const supabase = createClient();

  return useQuery({
    queryKey: ['materias'],
    queryFn: async () => {
      const { data, error } = await supabase.from('materias').select('id,nome').order('nome');
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useDefinirMateria() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { questaoId: string; materiaId: number }) => {
      const { error } = await supabase.rpc('admin_definir_materia', {
        p_questao_id: input.questaoId,
        p_materia_id: input.materiaId,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['criadores'] }),
  });
}

export function useEditarTexto() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: { questaoId: string; enunciado: string; alternativas: Record<string, string> }) => {
      const { error } = await supabase.rpc('admin_editar_texto', {
        p_questao_id: input.questaoId,
        p_enunciado: input.enunciado,
        p_alternativas: input.alternativas,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['criadores'] }),
  });
}
