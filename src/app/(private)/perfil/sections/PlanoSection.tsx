'use client';

import Link from 'next/link';
import { Gauge } from 'lucide-react';
import { textoRenovacao } from '@/app/components/CotaSemanalCard';
import { useCotaSemanal } from '@/hooks/use-cota';
import { Secao } from './Secao';

const NOMES: Record<string, string> = { max: 'Max', premium: 'Premium' };

export function PlanoSection({ plano }: { plano: string }) {
  const { data: cota, isError } = useCotaSemanal();

  return (
    <Secao Icone={Gauge} titulo={`Plano ${NOMES[plano] ?? 'Gratuito'}`} descricao="Seu uso nesta semana.">
      {cota ? (
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-[13px] text-muted">Respondidas</dt>
            <dd className="font-bebas text-4xl tabular-nums text-text-base">
              {cota.usadas}
              {cota.limite_semanal !== null && <span className="text-2xl text-muted"> de {cota.limite_semanal}</span>}
            </dd>
          </div>
          <div>
            <dt className="text-[13px] text-muted">Máximo por simulado</dt>
            <dd className="font-bebas text-4xl tabular-nums text-text-base">{cota.max_por_simulado}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-sm text-muted">{isError ? 'Não foi possível carregar seu uso agora.' : 'Carregando…'}</p>
      )}

      {cota && cota.limite_semanal !== null && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface2" aria-hidden="true">
          <span
            className="block h-full origin-left bg-accent motion-safe:animate-preencher"
            style={{ width: `${Math.min(100, (cota.usadas / cota.limite_semanal) * 100)}%` }}
          />
        </div>
      )}
      {cota && (
        <p className="mt-3 text-[13px] text-muted">
          {cota.limite_semanal === null ? 'Seu plano não tem limite semanal.' : `${textoRenovacao(cota.renova_em)}.`}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Link href="/filtros" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-semibold text-text-base hover:border-accent">
          Montar simulado
        </Link>
        {cota?.restantes === 0 && plano === 'gratuito' && (
          <Link href="/checkout/premium" className="text-sm font-medium text-accent underline">Conhecer o Premium</Link>
        )}
      </div>
    </Secao>
  );
}
