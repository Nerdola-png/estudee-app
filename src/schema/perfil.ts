import { z } from 'zod';

// --- Sub-schemas para validações específicas ---

// Validação de código OTP para e-mail
export const otpCodeSchema = z.object({
  codigoOtp: z.string().length(6, 'O código deve ter 6 dígitos.'),
});

// Validação de código SMS para telefone
export const smsCodeSchema = z.object({
  codigoSms: z.string().length(6, 'O código deve ter 6 dígitos.'),
});

// Schema principal do perfil
export const perfilSchema = z.object({
  // Dados pessoais
  telefone: z.string().refine(
    (value) => value === '' || /^(\d{10,11})$/.test(value.replace(/\D/g, '')),
    'Informe um telefone válido com DDD (10 ou 11 dígitos).',
  ),
  concurso_alvo: z.string().trim().max(100, 'Use até 100 caracteres.'),

  // Localização
  uf: z.string().refine(
    (value) => value === '' || /^[A-Z]{2}$/.test(value),
    'Selecione uma UF válida.',
  ),
  municipio_ibge: z.string().refine(
    (value) => value === '' || /^[0-9]{7}$/.test(value),
    'Selecione um município da lista.',
  ),
});

export type PerfilData = z.infer<typeof perfilSchema>;
export type OtpCodeData = z.infer<typeof otpCodeSchema>;
export type SmsCodeData = z.infer<typeof smsCodeSchema>;

// Concurso/prova alvo: a mesma lista no cadastro e no perfil. O banco guarda o `id`.
export const CONCURSOS = [
  { id: 'federal', nome: 'Concursos Federais' },
  { id: 'estadual', nome: 'Concursos Estaduais' },
  { id: 'municipal', nome: 'Concursos Municipais' },
  { id: 'vestibular', nome: 'Vestibulares' },
  { id: 'oab', nome: 'OAB' },
  { id: 'enem', nome: 'Enem' },
  { id: 'fuvest', nome: 'Fuvest' },
  { id: 'unicamp', nome: 'Unicamp' },
  { id: 'ita', nome: 'ITA' },
  { id: 'ime', nome: 'IME' },
  { id: 'bb', nome: 'Banco do Brasil' },
  { id: 'caixa', nome: 'Caixa Econômica' },
  { id: 'bndes', nome: 'BNDES' },
  { id: 'ibama', nome: 'IBAMA' },
  { id: 'icmbio', nome: 'ICMBio' },
  { id: 'pf', nome: 'Polícia Federal' },
  { id: 'prf', nome: 'Polícia Rodoviária Federal' },
  { id: 'receita', nome: 'Receita Federal' },
  { id: 'fiscal', nome: 'Fiscal Tributário' },
  { id: 'magisterio', nome: 'Magistério' },
  { id: 'saude', nome: 'Área da Saúde' },
  { id: 'ti', nome: 'Tecnologia da Informação' },
  { id: 'outro', nome: 'Outro' },
];

/** Nome para exibir; valores gravados antes da lista única aparecem como estão. */
export const nomeConcurso = (id: string) => CONCURSOS.find((c) => c.id === id)?.nome ?? id;
