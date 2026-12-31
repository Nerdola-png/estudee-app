import { z } from 'zod';

export const cadernoErrosSchema = z.object({
  total: z.number().int(),
  materias: z.array(z.object({ id: z.number().int(), nome: z.string(), total: z.number().int() })),
  pode_revisar: z.boolean(),
});

export type CadernoErros = z.infer<typeof cadernoErrosSchema>;
