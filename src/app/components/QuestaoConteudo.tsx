import { ImagensQuestao } from '@/app/components/ImagensQuestao';
import { TextoFormatado } from '@/app/components/TextoFormatado';
import { partesOrigemQuestao } from '@/lib/origem-questao';
import type { Imagem } from '@/schema/imagem';

// Exibição de uma questão, usada pelo simulado e pelo painel de criadores:
// a conferência no painel precisa ser igual ao que o usuário vê.
type QuestaoExibida = {
  enunciado: string;
  texto_base?: { titulo: string | null; conteudo: string; fonte: string | null; imagens: Imagem[] } | null;
  imagens: Imagem[];
  banca: string | null;
  ano: number | null;
  cargo: string | null;
  estado_prova: string | null;
};

export function EnunciadoQuestao({ questao }: { questao: QuestaoExibida }) {
  // Ex.: "FGV, 2023, Analista Judiciário, Nacional" ou "FGV, 2023, OAB, SP" (só inclui o que existir)
  const origem = partesOrigemQuestao(questao).join(', ');

  return (
    <>
      {questao.texto_base && (
        <div className="mb-4 rounded-lg border border-border bg-bg/40 p-4 md:p-5">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">Texto de apoio</p>
          {questao.texto_base.titulo && (
            <p className="mb-2 text-base font-semibold text-text-base">{questao.texto_base.titulo}</p>
          )}
          <p className="whitespace-pre-line text-base leading-7 text-text-base/90"><TextoFormatado texto={questao.texto_base.conteudo} /></p>
          {questao.texto_base.imagens.length > 0 && (
            <div className="mt-4">
              <ImagensQuestao imagens={questao.texto_base.imagens} />
            </div>
          )}
          {questao.texto_base.fonte && (
            <p className="mt-3 text-xs text-muted">Fonte: {questao.texto_base.fonte}</p>
          )}
        </div>
      )}
      <div className="mb-6 rounded-lg border border-border bg-bg/40 p-4">
        <p className="whitespace-pre-line text-lg font-medium leading-8 text-text-base md:text-xl">
          {origem && `(${origem}) `}
          <TextoFormatado texto={questao.enunciado} />
        </p>
      </div>

      <ImagensQuestao imagens={questao.imagens} />
    </>
  );
}

const ESTILOS = {
  correta: { caixa: 'border-green bg-green/10 text-text-base', letra: 'border-green bg-green text-surface' },
  errada: { caixa: 'border-red-500/60 bg-red-500/10 text-text-base', letra: 'border-red-500 bg-red-500 text-surface' },
  marcada: { caixa: 'border-accent bg-accent/10 text-text-base', letra: 'border-accent bg-accent text-bg' },
  neutra: {
    caixa: 'border-border bg-bg/40 text-muted hover:border-muted hover:text-text-base',
    letra: 'border-border bg-bg text-text-base',
  },
};

export function AlternativaQuestao({
  letra,
  texto,
  estado,
  disabled,
  onClick,
}: {
  letra: string;
  texto: string;
  estado: keyof typeof ESTILOS;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-start gap-3 rounded-lg border px-4 py-4 text-left transition-colors ${ESTILOS[estado].caixa}`}
    >
      <span className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-full border text-sm font-bold ${ESTILOS[estado].letra}`}>
        {letra}
      </span>
      <span className="flex-1 leading-7"><TextoFormatado texto={texto} /></span>
    </button>
  );
}
