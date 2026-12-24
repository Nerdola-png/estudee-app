'use client';

import { MINIMO_QUESTOES, type CotaSemanal } from '@/schema/cota';

const ATALHOS = [10, 20, 30, 40, 60, 100] as const;

interface SeletorQuantidadeProps {
  cota: CotaSemanal;
  value: number;
  onChange: (valor: number) => void;
}

// Atalhos que cabem no que sobra da semana, campo livre e "usar o que sobra".
export function SeletorQuantidade({ cota, value, onChange }: SeletorQuantidadeProps) {
  const maximo = cota.maximo_agora;
  const semLimite = cota.restantes === null;
  const passaDoMaximo = value > maximo;
  const abaixoDoMinimo = value < MINIMO_QUESTOES;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quantidade de questões">
        {ATALHOS.map((tamanho) => {
          const cabe = tamanho <= maximo;
          const ativo = value === tamanho;
          return (
            <button
              key={tamanho}
              type="button"
              disabled={!cabe}
              aria-pressed={ativo}
              title={cabe ? undefined : semLimite ? 'Acima do máximo do seu plano' : 'Acima do que sobra na semana'}
              onClick={() => onChange(tamanho)}
              className={`min-w-14 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
                ativo
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-border text-text-base hover:border-muted disabled:cursor-not-allowed disabled:text-muted disabled:opacity-40 disabled:hover:border-border'
              }`}
            >
              {tamanho}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-muted">
          Outro número
          <input
            type="number"
            inputMode="numeric"
            min={MINIMO_QUESTOES}
            max={maximo}
            value={Number.isNaN(value) ? '' : value}
            onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Math.trunc(Number(e.target.value)))}
            className="w-24 rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-base outline-none focus:border-accent"
          />
        </label>
        {!semLimite && maximo >= MINIMO_QUESTOES && (
          <button
            type="button"
            onClick={() => onChange(maximo)}
            className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-text-base transition-colors hover:border-muted"
          >
            Usar o que sobra ({maximo})
          </button>
        )}
      </div>

      <p className={`text-xs ${passaDoMaximo || abaixoDoMinimo ? 'text-red-400' : 'text-muted'}`} role={passaDoMaximo || abaixoDoMinimo ? 'alert' : undefined}>
        {maximo < MINIMO_QUESTOES
          ? 'Não há questões suficientes para um simulado nesta semana.'
          : passaDoMaximo
            ? semLimite
              ? `O máximo do seu plano é ${maximo} questões por simulado.`
              : `Você tem ${maximo} ${maximo === 1 ? 'questão restante' : 'questões restantes'} nesta semana. Escolha até ${maximo}.`
            : abaixoDoMinimo
              ? `Escolha ao menos ${MINIMO_QUESTOES} questões.`
              : `De ${MINIMO_QUESTOES} a ${maximo} questões.`}
      </p>
    </div>
  );
}
