'use client';

import { useQuery } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { cotaSemanalSchema } from '@/schema/cota';

export const COTA_QUERY_KEY = ['cota-semanal'] as const;

export function useCotaSemanal() {
  const supabase = createClient();

  return useQuery({
    queryKey: COTA_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('obter_cota_semanal');
      if (error) throw error;
      return cotaSemanalSchema.parse(data);
    },
    staleTime: 0,
  });
}
