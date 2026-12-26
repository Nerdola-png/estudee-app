import { z } from 'zod';

export const MOTIVOS_REPORTE = {
  gabarito: 'Gabarito errado',
  enunciado: 'Enunciado ou alternativas com erro',
  comentario: 'Comentário errado',
  imagem: 'Imagem faltando ou ilegível',
  outro: 'Outro problema',
} as const;

export type MotivoReporte = keyof typeof MOTIVOS_REPORTE;

export const reporteSchema = z.object({
  motivo: z.enum(['gabarito', 'enunciado', 'comentario', 'imagem', 'outro'], { message: 'Escolha o problema.' }),
  descricao: z.string().max(1000, 'Use até 1000 caracteres.'),
});

export type ReporteForm = z.infer<typeof reporteSchema>;
