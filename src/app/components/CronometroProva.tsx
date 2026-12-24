'use client';

import { useEffect, useRef, useState } from 'react';

function formatar(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

interface CronometroProvaProps {
  prazoFim: string;
  agoraServidor: string;
}

// Contagem regressiva ancorada no relógio do servidor (a diferença para o relógio do aparelho é
// medida a cada carregamento da sessão). Ao zerar só avisa: o simulado continua e as respostas dadas
// depois do prazo são sinalizadas no resultado.
export function CronometroProva({ prazoFim, agoraServidor }: CronometroProvaProps) {
  const [restanteMs, setRestanteMs] = useState(() => Date.parse(prazoFim) - Date.parse(agoraServidor));
  const [avisoDispensado, setAvisoDispensado] = useState(false);
  const offsetRef = useRef(0);

  useEffect(() => {
    offsetRef.current = Date.parse(agoraServidor) - Date.now();
    const prazo = Date.parse(prazoFim);
    const id = window.setInterval(() => {
      setRestanteMs(prazo - (Date.now() + offsetRef.current));
    }, 1000);
    return () => window.clearInterval(id);
  }, [prazoFim, agoraServidor]);

  const esgotado = restanteMs <= 0;

  return (
    <>
      <section className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Tempo restante da prova</p>
          <p
            aria-live="off"
            className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${esgotado ? 'text-accent' : 'text-text-base'}`}
          >
            {formatar(restanteMs)}
          </p>
        </div>
        <span className="text-xs text-muted">{esgotado ? 'Tempo previsto encerrado' : 'Sem pausa'}</span>
      </section>

      {esgotado && !avisoDispensado && (
        <div
          role="alert"
          className="fixed right-3 top-3 z-[70] w-[calc(100%-1.5rem)] max-w-sm rounded-xl border border-accent bg-accent/15 p-4 shadow-lg backdrop-blur-sm sm:right-6 sm:top-6"
        >
          <p className="text-sm font-semibold text-accent">O tempo previsto para esta prova acabou.</p>
          <p className="mt-1 text-sm leading-relaxed text-text-base">
            Você pode continuar respondendo. As respostas dadas depois do prazo serão sinalizadas no resultado.
          </p>
          <button
            type="button"
            onClick={() => setAvisoDispensado(true)}
            className="mt-3 rounded-lg bg-accent px-4 py-2 text-sm font-bold text-bg transition-colors hover:bg-accent2"
          >
            OK
          </button>
        </div>
      )}
    </>
  );
}
