import { z } from 'zod';

export const provaCompletaSchema = z.object({
  id: z.string().uuid(),
  nome: z.string(),
  banca: z.string().nullable(),
  ano: z.number().int().nullable(),
  estado: z.string().nullable(),
  total_questoes: z.number().int(),
  duracao_minutos: z.number().int(),
  idiomas: z.boolean(),
  categoria: z.string().optional(),
});

export const provasCompletasSchema = z.array(provaCompletaSchema);

export const novaProvaCompletaSchema = z.object({
  sessao_id: z.string().uuid(),
  total_questoes: z.number().int(),
  prazo_fim: z.string(),
});

export type Idioma = 'ingles' | 'espanhol';
export type ProvaCompleta = z.infer<typeof provaCompletaSchema>;
