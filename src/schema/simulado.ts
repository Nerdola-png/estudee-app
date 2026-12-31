import { z } from 'zod';

export const tipoSimuladoSchema = z.enum(['concurso', 'vestibular', 'enem', 'exame']);
export type TipoSimulado = z.infer<typeof tipoSimuladoSchema>;

export const NOME_DO_TIPO: Record<TipoSimulado, string> = {
  concurso: 'Concursos',
  vestibular: 'Vestibulares',
  enem: 'ENEM',
  exame: 'Exames Nacionais',
};

export const opcoesSimuladoSchema = z.object({
  total: z.number().int(),
  anos: z.array(z.number().int()),
  escolaridades: z.array(z.string()),
  bancas: z.array(z.object({ id: z.number(), nome: z.string() })),
  materias: z.array(z.object({ id: z.number(), nome: z.string() })),
  vestibulares: z.array(z.string()),
  corporacoes: z.array(z.object({ corporacao: z.string(), estado: z.string().nullable().transform((v) => v ?? '') })),
  exames: z.array(z.object({ id: z.string(), nome: z.string() })),
});
