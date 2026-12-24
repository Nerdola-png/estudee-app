'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { questaoCriadoresSchema, resumoCriadoresSchema } from '@/schema/criadores';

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
