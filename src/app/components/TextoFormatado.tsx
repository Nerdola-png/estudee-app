import { Fragment, type ReactNode } from 'react';

// Destaques que vêm da prova original: **negrito** e <u>sublinhado</u> (podem vir um dentro do outro).
// Só essas duas marcas são interpretadas; o resto é texto puro (nada de HTML).
// O negrito exige espaço ou pontuação em volta, para não confundir com potência ("2**3").
const MARCA = /<u>([\s\S]+?)<\/u>|(?<![\p{L}\p{N}*])\*\*(?=[^\s*])([\s\S]*?[^\s*])\*\*(?![\p{L}\p{N}*])/gu;

function formatar(texto: string): ReactNode[] {
  const partes: ReactNode[] = [];
  let fim = 0;
  for (const achado of texto.matchAll(MARCA)) {
    const [marca, sublinhado, negrito] = achado;
    partes.push(texto.slice(fim, achado.index));
    partes.push(
      sublinhado !== undefined ? (
        <u key={achado.index} className="decoration-2 underline-offset-4">{formatar(sublinhado)}</u>
      ) : (
        <strong key={achado.index} className="font-extrabold">{formatar(negrito)}</strong>
      ),
    );
    fim = achado.index + marca.length;
  }
  partes.push(texto.slice(fim));
  return partes;
}

export function TextoFormatado({ texto }: { texto: string }) {
  return <Fragment>{formatar(texto)}</Fragment>;
}
