'use client';

import { useSyncExternalStore } from 'react';
import {
  EVENTO_TEMA,
  aplicarTema,
  lerTema,
  type Tema,
} from '@/lib/tema';

const OPCOES: { valor: Tema; rotulo: string }[] = [
  { valor: 'claro', rotulo: 'Tema claro' },
  { valor: 'escuro', rotulo: 'Tema escuro' },
];

function assinar(callback: () => void) {
  window.addEventListener(EVENTO_TEMA, callback);
  return () => window.removeEventListener(EVENTO_TEMA, callback);
}

function Icone({ valor }: { valor: Tema }) {
  const traco = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  if (valor === 'claro') {
    return (
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" {...traco}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true" {...traco}>
      <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" />
    </svg>
  );
}

export function ThemeToggle({ className = '' }: { className?: string }) {
  // No servidor ainda não se sabe o tema: nenhum botão marcado até o navegador assumir.
  const tema = useSyncExternalStore<Tema | null>(assinar, lerTema, () => null);

  return (
    <div role="group" aria-label="Tema do site" className={`inline-flex rounded-lg border border-border bg-surface p-0.5 ${className}`}>
      {OPCOES.map(({ valor, rotulo }) => (
        <button
          key={valor}
          type="button"
          title={rotulo}
          aria-label={rotulo}
          aria-pressed={tema === valor}
          onClick={() => aplicarTema(valor)}
          className={`flex size-8 items-center justify-center rounded-md transition-colors ${
            tema === valor ? 'bg-accent text-bg' : 'text-muted hover:text-text-base'
          }`}
        >
          <Icone valor={valor} />
        </button>
      ))}
    </div>
  );
}
