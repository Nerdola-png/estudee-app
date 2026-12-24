'use client';

import { Button } from '@/app/components/ui/button';
import { useReportes, useResolverReporte } from '@/hooks/use-criadores';
import { MOTIVOS_REPORTE } from '@/schema/reporte';

export function FilaReportes({ onAbrir }: { onAbrir: (codigo: string) => void }) {
  const { data: reportes, error, isPending } = useReportes();
  const resolver = useResolverReporte();

  if (isPending) return <p className="text-sm text-muted">Carregando reportes…</p>;
  if (error) return <p role="alert" className="text-sm text-red-400">Não foi possível carregar os reportes.</p>;
  if (reportes.length === 0) return <p className="text-sm text-muted">Nenhum erro reportado em aberto.</p>;

  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
      {reportes.map((reporte) => (
        <li key={reporte.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              {reporte.codigo} · {MOTIVOS_REPORTE[reporte.motivo]}
              {!reporte.ativo && ' · desativada'}
            </p>
            {reporte.descricao && <p className="mt-1 whitespace-pre-line text-sm text-text-base">{reporte.descricao}</p>}
            <p className="mt-1 text-xs text-muted">{new Date(reporte.criado_em).toLocaleString('pt-BR')}</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onAbrir(reporte.codigo)}>Abrir</Button>
            <Button type="button" variant="outline" disabled={resolver.isPending} onClick={() => resolver.mutate(reporte.id)}>
              Resolvido
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
