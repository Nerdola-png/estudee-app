type OrigemQuestao = {
  banca: string | null;
  ano: number | null;
  cargo: string | null;
  estado_prova: string | null;
};

function normalizarTexto(valor: string | null) {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// Em provas que não são de concurso, mostra o tipo da prova no lugar do cargo.
// No banco, o cargo dos exames nacionais já leva o nome do exame ("OAB", "ENEM",
// "Exame Nacional da Magistratura"); "Advogado" sozinho é cargo de concurso.
// Para incluir novas regras, basta acrescentar uma linha abaixo.
const TIPOS_DE_PROVA: { rotulo: string; padrao: RegExp }[] = [
  { rotulo: 'ENEM', padrao: /\benem\b/ },
  { rotulo: 'OAB', padrao: /\boab\b/ },
  { rotulo: 'Vestibular', padrao: /vestibular|universitari/ },
];

function rotuloCargoOuProva(banca: string | null, cargo: string | null) {
  const textoBanca = normalizarTexto(banca);
  const textoCargo = normalizarTexto(cargo);

  // O banco já envia "Vestibular <universidade>": mantém para dizer de onde é.
  if (textoCargo.startsWith('vestibular ')) return cargo;

  const tipo = TIPOS_DE_PROVA.find(({ padrao }) => padrao.test(textoBanca) || padrao.test(textoCargo));
  return tipo ? tipo.rotulo : cargo;
}

// Banca, ano, cargo e estado, só com o que existir.
// Provas de âmbito nacional não mostram o estado.
export function partesOrigemQuestao({ banca, ano, cargo, estado_prova }: OrigemQuestao) {
  const estado = normalizarTexto(estado_prova) === 'nacional' ? null : estado_prova;

  return [banca, ano?.toString(), rotuloCargoOuProva(banca, cargo), estado]
    .filter((parte): parte is string => Boolean(parte?.trim()));
}
