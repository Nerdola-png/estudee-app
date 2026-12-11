import { z } from 'zod';

// A coluna `imagens` (questoes e textos_base) guarda a URL pública em texto.
// O formato { path, alt }, previsto na migration original, também é aceito.
export const imagemSchema = z.union([
  z.string().transform((path) => ({ path, alt: 'Imagem da questão' })),
  z.object({ path: z.string(), alt: z.string() }),
]);

export type Imagem = z.infer<typeof imagemSchema>;
