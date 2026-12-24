import {
  IconeExames,
  IconeJudiciaria,
  IconeJuridica,
  IconeOab,
  IconePolicial,
  IconeVestibular,
} from './Ilustracoes';

// "Cargo — BANCA UF ANO (código do arquivo)" vira título e origem, sem o código.
export function separarNome(nome: string) {
  const [titulo, ...resto] = nome.replace(/\s*\([^()]*_[^()]*\)\s*$/, '').split(' — ');
  return { titulo, origem: resto.join(' — ') };
}

export function iconeDaProva(nome: string) {
  if (/pol[ií]cia|brigada|bombeiro|penal|soldado/i.test(nome)) return IconePolicial;
  if (/\boab\b|ordem/i.test(nome)) return IconeOab;
  if (/magistratura|juiz|tribunal|judici/i.test(nome)) return IconeJudiciaria;
  if (/procurador|promotor|defensor|advogad|jur[ií]dic/i.test(nome)) return IconeJuridica;
  if (/vestibular|enem/i.test(nome)) return IconeVestibular;
  return IconeExames;
}
