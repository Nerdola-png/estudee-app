'use client';

import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/client';

const novaRevisaoSchema = z.object({ sessao_id: z.string().uuid() });

export function useIniciarRevisaoErros() {
  const supabase = createClient();

  return useMutation({
    mutationFn: async (input: { totalQuestoes: number; materiaIds: number[]; mostrarGabaritoAgora: boolean }) => {
      const { data, error } = await supabase.rpc('iniciar_revisao_erros', {
        p_total_questoes: input.totalQuestoes,
        p_materia_ids: input.materiaIds.length > 0 ? input.materiaIds : undefined,
        p_mostrar_gabarito_agora: input.mostrarGabaritoAgora,
      });

      if (error) throw error;
      return novaRevisaoSchema.parse(data);
    },
  });
}
