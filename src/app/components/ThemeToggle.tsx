'use client';

import { useSyncExternalStore } from 'react';
import {
  EVENTO_TEMA,
  aplicarTema,
  lerPreferenciaTema,
  type PreferenciaTema,
} from '@/lib/tema';

const OPCOES: { valor: PreferenciaTema; rotulo: string }[] = [
  { valor: 'claro', rotulo: 'Tema claro' },
  { valor: 'auto', rotulo: 'Tema automático (segue o sistema)' },
  { valor: 'escuro', rotulo: 'Tema escuro' },
];

function assinar(callback: () => void) {
  window.addEventListener(EVENTO_TEMA, callback);
  return () => window.removeEventListener(EVENTO_TEMA, callback);
}

function Icone({ valor }: { valor: PreferenciaTema }) {
  const traco = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (valor === 'claro') {
    return (
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" {...traco}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  }
  if (valor === 'escuro') {
    return (
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" {...traco}>
        <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" {...traco}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  const pref = useSyncExternalStore(assinar, lerPreferenciaTema, () => 'auto' as PreferenciaTema);

  return (
    <div role="group" aria-label="Tema do site" className={`inline-flex rounded-lg border border-border bg-surface p-0.5 ${className}`}>
      {OPCOES.map(({ valor, rotulo }) => (
        <button
          key={valor}
          type="button"
          title={rotulo}
          aria-label={rotulo}
          aria-pressed={pref === valor}
          onClick={() => aplicarTema(valor)}
          className={`flex size-8 items-center justify-center rounded-md transition-colors ${
            pref === valor ? 'bg-accent text-bg' : 'text-muted hover:text-text-base'
          }`}
        >
          <Icone valor={valor} />
        </button>
      ))}
    </div>
  );
}
