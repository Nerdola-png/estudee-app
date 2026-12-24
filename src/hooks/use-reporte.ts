'use client';

import { useMutation } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import type { ReporteForm } from '@/schema/reporte';

export function useReportarErro() {
  const supabase = createClient();

  return useMutation({
    mutationFn: async (input: ReporteForm & { questaoId: string }) => {
      const { error } = await supabase.rpc('reportar_erro', {
        p_questao_id: input.questaoId,
        p_motivo: input.motivo,
        p_descricao: input.descricao,
      });
      if (error) throw error;
    },
  });
}
