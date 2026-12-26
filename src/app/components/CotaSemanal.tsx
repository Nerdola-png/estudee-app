import Link from 'next/link';
import { textoRenovacao } from '@/app/components/CotaSemanalCard';
import type { CotaSemanal } from '@/schema/cota';

// Consumo da semana, sem pressão. O Premium só aparece quando a cota acaba.
export function ResumoDaSemana({ cota, agora }: { cota: CotaSemanal; agora?: number }) {
  const { limite_semanal: limite, usadas, restantes, renova_em: renovaEm } = cota;
  const questoes = usadas === 1 ? 'questão respondida' : 'questões respondidas';

  if (limite === null || restantes === null) {
    return <p className="mt-10 [@media(max-height:920px)]:mt-5 text-sm text-muted"><strong className="text-text-base">{usadas} {questoes}</strong> nesta semana. Seu plano não tem limite semanal.</p>;
  }

  return (
    <div className="mt-10 [@media(max-height:920px)]:mt-5 max-w-3xl">
      <p className="text-sm text-muted">
        <strong className="text-text-base">{usadas} de {limite} questões</strong> usadas nesta semana. {textoRenovacao(renovaEm, agora)}.
      </p>
      <div className="mt-2 h-2 bg-surface2" role="img" aria-label={`${usadas} de ${limite} questões usadas`}>
        <div className="h-full bg-accent" style={{ width: `${Math.min(100, (usadas / limite) * 100)}%` }} />
      </div>
      {restantes === 0 && cota.plano === 'gratuito' && (
        <Link href="/checkout/premium" className="mt-3 inline-flex text-sm font-medium text-accent underline">
          Quer estudar mais? Conheça o Premium
        </Link>
      )}
    </div>
  );
}
