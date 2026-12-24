'use client';

import { useEffect, useState } from 'react';

const INICIO_SEGUNDOS = 5 * 3600; // exemplo: prova de 5 horas
const VOLTA_APOS = 45; // o exemplo recomeça sozinho

function formatar(segundos: number) {
  const h = Math.floor(segundos / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  const s = segundos % 60;
  return [h, m, s].map((n) => n.toString().padStart(2, '0')).join(':');
}

// Mockup ilustrativo da prova completa: cronômetro regressivo de exemplo (parado com "reduzir movimento").
export function ProvaCompletaDemo() {
  const [passou, setPassou] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setPassou((p) => (p + 1) % VOLTA_APOS), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-6" aria-hidden="true">
      <div className="absolute -left-6 top-0 h-32 w-32 rounded-full bg-accent/10 blur-3xl motion-safe:animate-brilho" />
      <div className="relative">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-4">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">Prova completa</span>
          <span className="rounded-full border border-border px-2.5 py-1 text-[10px] text-muted">Exemplo</span>
        </div>

        <div className="mb-4 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Tempo restante da prova</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums text-accent sm:text-4xl">
            {formatar(INICIO_SEGUNDOS - passou)}
          </p>
        </div>

        <div className="rounded-xl bg-surface2 p-4">
          <div className="mb-3 flex items-center justify-between text-xs text-muted">
            <span>Questão 37 de 100</span>
            <span>Sem pausa</span>
          </div>
          <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-border">
            <div className="h-full w-[37%] rounded-full bg-accent" />
          </div>
          <div className="space-y-2">
            <div className="h-2 w-full rounded bg-border" />
            <div className="h-2 w-5/6 rounded bg-border" />
            <div className="h-2 w-2/3 rounded bg-border" />
          </div>
        </div>
      </div>
    </div>
  );
}
