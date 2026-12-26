'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { novaProvaCompletaSchema, provasCompletasSchema, type Idioma } from '@/schema/prova-completa';

export function useProvasCompletas(habilitado: boolean) {
  const supabase = createClient();

  return useQuery({
    queryKey: ['provas-completas'],
    enabled: habilitado,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('listar_provas_completas');
      if (error) throw error;
      return provasCompletasSchema.parse(data);
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useIniciarProvaCompleta() {
  const supabase = createClient();

  return useMutation({
    mutationFn: async ({ provaId, idioma }: { provaId: string; idioma?: Idioma }) => {
      const { data, error } = await supabase.rpc('iniciar_prova_completa', { p_prova_id: provaId, p_idioma: idioma });
      if (error) throw error;
      return novaProvaCompletaSchema.parse(data);
    },
  });
}
