// Ícones e ilustrações próprias da página inicial, em SVG. Usam só as cores do tema
// (accent, text-base, muted, border) e param quando o usuário pede "reduzir movimento".

interface IconeProps {
  className?: string;
}

const TRACO = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

// --- Categorias (faixa de provas) ---

export function IconeJuridica({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <path d="M24 8v32M14 40h20M24 12H12M24 12h12" />
      <path d="M12 12l-6 14a6 6 0 0 0 12 0l-6-14zM36 12l-6 14a6 6 0 0 0 12 0l-6-14z" />
    </svg>
  );
}

export function IconeJudiciaria({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <path d="M6 18L24 8l18 10M8 18h32M10 40h28M6 44h36" />
      <path d="M12 22v14M20 22v14M28 22v14M36 22v14" />
    </svg>
  );
}

export function IconePolicial({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <path d="M24 6l14 5v11c0 9-6 16-14 20C16 38 10 31 10 22V11l14-5z" />
      <path d="M24 16l2.4 5 5.6.6-4.2 3.8 1.2 5.5L24 28l-5 2.9 1.2-5.5L16 21.6l5.6-.6L24 16z" />
    </svg>
  );
}

export function IconeVestibular({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <path d="M4 18l20-9 20 9-20 9-20-9z" />
      <path d="M12 23v9c0 3 5 6 12 6s12-3 12-6v-9M44 18v12" />
    </svg>
  );
}

export function IconeOab({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <rect x="6" y="16" width="36" height="24" rx="4" />
      <path d="M17 16v-4a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M6 28h36" />
      <path d="M21 28v4h6v-4" />
    </svg>
  );
}

export function IconeExames({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <path d="M12 6h24a2 2 0 0 1 2 2v22a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
      <path d="M17 14h14M17 20h14M17 26h7" />
      <circle cx="33" cy="35" r="5" />
      <path d="M30 39l-2 6 5-2 5 2-2-6" />
    </svg>
  );
}

// --- Vantagens (três em linha) ---

export function IconeCelular({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <rect x="14" y="5" width="20" height="38" rx="4" />
      <path d="M21 10h6" />
      <circle cx="24" cy="37" r="1.5" className="motion-safe:animate-brilho" fill="currentColor" />
      <path d="M19 22h10M19 27h10M19 17h6" />
    </svg>
  );
}

export function IconeGratis({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <rect x="6" y="20" width="36" height="22" rx="3" />
      <path d="M4 14h40v6H4zM24 14v28" />
      <path d="M24 14c-3-7-12-7-12-2 0 3 6 2 12 2zM24 14c3-7 12-7 12-2 0 3-6 2-12 2z" />
    </svg>
  );
}

export function IconePix({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <path d="M24 5l8 8-8 8-8-8 8-8zM24 27l8 8-8 8-8-8 8-8z" />
      <path d="M5 24l8-8 8 8-8 8-8-8zM27 24l8-8 8 8-8 8-8-8z" />
    </svg>
  );
}

// --- Ilustrações dos passos de "Como funciona" ---

export function PassoConta({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
      <rect x="22" y="10" width="76" height="60" rx="8" className="fill-surface2 stroke-border" strokeWidth="2" />
      <circle cx="46" cy="34" r="9" className="fill-accent/25 stroke-accent" strokeWidth="2" />
      <path d="M32 58c2-8 8-12 14-12s12 4 14 12" className="fill-none stroke-accent" strokeWidth="2" strokeLinecap="round" />
      <rect x="66" y="28" width="22" height="4" rx="2" className="fill-border" />
      <rect x="66" y="38" width="16" height="4" rx="2" className="fill-border" />
      <g className="motion-safe:animate-brilho">
        <circle cx="90" cy="56" r="9" className="fill-accent" />
        <path d="M86 56l3 3 5-6" className="fill-none stroke-bg" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function PassoFoco({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
      <rect x="14" y="14" width="92" height="52" rx="8" className="fill-surface2 stroke-border" strokeWidth="2" />
      <rect x="24" y="26" width="26" height="10" rx="5" className="fill-accent/25 stroke-accent" strokeWidth="1.5" />
      <rect x="54" y="26" width="22" height="10" rx="5" className="fill-none stroke-border" strokeWidth="1.5" />
      <rect x="80" y="26" width="16" height="10" rx="5" className="fill-none stroke-border" strokeWidth="1.5" />
      <rect x="24" y="42" width="20" height="10" rx="5" className="fill-none stroke-border" strokeWidth="1.5" />
      <rect x="48" y="42" width="30" height="10" rx="5" className="fill-accent/25 stroke-accent" strokeWidth="1.5" />
      <circle cx="94" cy="52" r="6" className="fill-accent motion-safe:animate-brilho" />
    </svg>
  );
}

export function PassoResponder({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
      <rect x="14" y="8" width="92" height="64" rx="8" className="fill-surface2 stroke-border" strokeWidth="2" />
      <rect x="24" y="18" width="60" height="5" rx="2.5" className="fill-border" />
      <rect x="24" y="28" width="44" height="5" rx="2.5" className="fill-border" />
      <circle cx="30" cy="46" r="5" className="fill-none stroke-border" strokeWidth="1.5" />
      <circle cx="30" cy="60" r="5" className="fill-accent stroke-accent" strokeWidth="1.5" />
      <rect x="42" y="44" width="40" height="4" rx="2" className="fill-border" />
      <rect x="42" y="58" width="48" height="4" rx="2" className="fill-accent/50" />
      <g className="motion-safe:animate-brilho">
        <circle cx="96" cy="60" r="8" className="fill-green" />
        <path d="M92 60l3 3 5-6" className="fill-none stroke-bg" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function PassoResultado({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 120 80" className={className} aria-hidden="true">
      <rect x="14" y="8" width="92" height="64" rx="8" className="fill-surface2 stroke-border" strokeWidth="2" />
      <path d="M26 62h68" className="stroke-border" strokeWidth="2" strokeLinecap="round" />
      <rect x="32" y="38" width="12" height="24" rx="2" className="origin-bottom fill-accent/40 motion-safe:animate-crescer" />
      <rect x="54" y="26" width="12" height="36" rx="2" className="origin-bottom fill-accent motion-safe:animate-crescer [animation-delay:150ms]" />
      <rect x="76" y="32" width="12" height="30" rx="2" className="origin-bottom fill-accent/70 motion-safe:animate-crescer [animation-delay:300ms]" />
      <path d="M30 24l22-8 20 6 20-10" className="fill-none stroke-green" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
