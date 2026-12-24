import Link from 'next/link';
import type { CotaSemanal } from '@/schema/cota';

const SEGMENTOS = 10;
const DIA_MS = 24 * 60 * 60 * 1000;

// A semana sempre renova na segunda-feira às 00:00 (America/Sao_Paulo).
export function textoRenovacao(renovaEm: string, agora = Date.now()) {
  const dias = Math.max(1, Math.ceil((new Date(renovaEm).getTime() - agora) / DIA_MS));
  return dias === 1 ? 'Renova amanhã, segunda-feira' : `Renova na segunda-feira, em ${dias} dias`;
}

// Mostra o consumo da semana de forma leve: incentivo, sem pressão. O Premium só aparece quando a cota acaba.
export function CotaSemanalCard({ cota, agora }: { cota: CotaSemanal; agora?: number }) {
  const { limite_semanal: limite, usadas, restantes, renova_em: renovaEm } = cota;
  const ilimitado = limite === null || restantes === null;
  const esgotada = !ilimitado && restantes === 0;
  const preenchidos = ilimitado ? 0 : Math.min(SEGMENTOS, Math.round((usadas / limite) * SEGMENTOS));

  let titulo = `Você já respondeu ${usadas} ${usadas === 1 ? 'questão' : 'questões'} essa semana! Continue!`;
  if (usadas === 0) titulo = 'Sua semana começou. Bons estudos!';
  if (esgotada) titulo = `Você usou as ${limite} questões desta semana.`;

  let detalhe = 'Sem limite semanal no seu plano.';
  if (!ilimitado) {
    detalhe = esgotada
      ? textoRenovacao(renovaEm, agora)
      : `${restantes} de ${limite} questões restantes · ${textoRenovacao(renovaEm, agora)}`;
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">Sua semana</p>
      <p className="mt-3 text-base font-semibold leading-snug text-text-base">{titulo}</p>
      {!ilimitado && (
        <div className="mt-3 flex gap-1" role="img" aria-label={`${usadas} de ${limite} questões usadas`}>
          {Array.from({ length: SEGMENTOS }, (_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i < preenchidos ? 'bg-accent' : 'bg-border'}`} />
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-muted">{detalhe}</p>
      {esgotada && cota.plano === 'gratuito' && (
        <Link href="/checkout/premium" className="mt-3 inline-flex text-sm font-medium text-accent underline">
          Quer estudar mais? Conheça o Premium
        </Link>
      )}
    </div>
  );
}
