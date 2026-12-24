import { z } from 'zod';

// Resposta de obter_cota_semanal(). limite_semanal e restantes são nulos no plano sem limite.
export const cotaSemanalSchema = z.object({
  plano: z.string(),
  limite_semanal: z.number().int().nullable(),
  usadas: z.number().int(),
  restantes: z.number().int().nullable(),
  max_por_simulado: z.number().int(),
  maximo_agora: z.number().int(),
  renova_em: z.string(),
});

export type CotaSemanal = z.infer<typeof cotaSemanalSchema>;

// Menor simulado que o banco aceita (iniciar_sessao).
export const MINIMO_QUESTOES = 5;
