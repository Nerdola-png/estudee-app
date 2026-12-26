import { z } from 'zod';
import { imagemSchema } from '@/schema/imagem';

export const resumoCriadoresSchema = z.object({
  usuarios_total: z.number().int(),
  usuarios_7_dias: z.number().int(),
  online_agora: z.number().int(),
  respondidas_hoje: z.number().int(),
  respondidas_semana: z.number().int(),
  assinantes_premium: z.number().int(),
  assinantes_max: z.number().int(),
  questoes_ativas: z.number().int(),
  questoes_inativas: z.number().int(),
  sem_comentario: z.number().int(),
  reportes_abertos: z.number().int(),
  primeira_sem_comentario: z.string().nullable(),
});

export const questaoCriadoresSchema = z.object({
  id: z.string().uuid(),
  codigo: z.string(),
  enunciado: z.string(),
  texto_base: z.object({
    titulo: z.string().nullable(),
    conteudo: z.string(),
    fonte: z.string().nullable(),
    imagens: z.array(imagemSchema).default([]),
  }).nullable(),
  imagens: z.array(imagemSchema).default([]),
  alternativas: z.array(z.object({ key: z.string(), texto: z.string() })),
  materia: z.string(),
  banca: z.string().nullable(),
  ano: z.number().int().nullable(),
  cargo: z.string().nullable(),
  estado_prova: z.string().nullable(),
  anulada: z.boolean(),
  gabarito: z.string().nullable(),
  justificativa: z.string().nullable(),
  ativo: z.boolean(),
  flags: z.array(z.string()),
  prova: z.string().nullable(),
  numero: z.number().int().nullable(),
  anterior: z.string().nullable(),
  proxima: z.string().nullable(),
  proxima_sem_comentario: z.string().nullable(),
});

export const reportesSchema = z.array(z.object({
  id: z.string().uuid(),
  codigo: z.string(),
  motivo: z.enum(['gabarito', 'enunciado', 'comentario', 'imagem', 'outro']),
  descricao: z.string(),
  criado_em: z.string(),
  ativo: z.boolean(),
}));

export const provasCriadoresSchema = z.array(z.object({
  id: z.string().uuid(),
  nome: z.string(),
  total: z.number().int(),
  sem_comentario: z.number().int(),
}));

export const buscaCriadoresSchema = z.object({
  total: z.number().int(),
  questoes: z.array(z.object({
    codigo: z.string(),
    numero: z.number().int().nullable(),
    trecho: z.string(),
    ativo: z.boolean(),
    comentada: z.boolean(),
  })),
});

export type FiltroBusca = {
  texto: string;
  provaId: string;
  numero: string;
  semComentario: boolean;
};

// O número da questão é o código de 5 dígitos; "2318" vira "02318".
export function normalizarCodigo(valor: string) {
  const digitos = valor.trim();
  return /^\d{1,5}$/.test(digitos) ? digitos.padStart(5, '0') : null;
}
