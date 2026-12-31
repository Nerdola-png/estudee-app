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

// --- Painel do aluno ---

// Cartão-resposta sobre uma pilha de livros, com lápis flutuando.
export function IlustracaoEstudo({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 260 190" className={className} aria-hidden="true">
      <circle cx="140" cy="92" r="78" className="fill-accent/10 motion-safe:animate-brilho" />
      <rect x="52" y="160" width="160" height="16" rx="4" className="fill-surface2 stroke-border" strokeWidth="2" />
      <rect x="66" y="144" width="140" height="16" rx="4" className="fill-accent/30 stroke-accent" strokeWidth="2" />
      <rect x="60" y="128" width="134" height="16" rx="4" className="fill-surface2 stroke-border" strokeWidth="2" />
      <g className="motion-safe:animate-flutuar">
        <rect x="84" y="18" width="94" height="106" rx="8" className="fill-surface stroke-border" strokeWidth="2" />
        <rect x="98" y="30" width="54" height="6" rx="3" className="fill-accent" />
        {[52, 70, 88, 106].map((y, linha) => (
          <g key={y}>
            {[104, 122, 140, 158].map((x, coluna) => (
              <circle key={x} cx={x} cy={y} r="5" className={coluna === [1, 3, 0, 2][linha] ? 'fill-green stroke-green' : 'fill-none stroke-border'} strokeWidth="1.8" />
            ))}
          </g>
        ))}
      </g>
      <g className="motion-safe:animate-flutuar [animation-delay:-3s]">
        <path d="M196 96l26-62 12 5-26 62-12 9z" className="fill-accent" />
        <path d="M222 34l3-7a4 4 0 0 1 5-2l4 2a4 4 0 0 1 2 5l-2 7z" className="fill-text-base" />
        <path d="M196 96l12 5-12 9z" className="fill-muted" />
      </g>
      <path d="M46 46v14M39 53h14" className="stroke-accent motion-safe:animate-brilho" strokeWidth="3" strokeLinecap="round" />
      <path d="M226 128v10M221 133h10" className="stroke-green motion-safe:animate-brilho [animation-delay:-2s]" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function IconeRelogio({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <circle cx="24" cy="24" r="17" />
      <path d="M24 13v11l8 5" className="motion-safe:animate-brilho" />
    </svg>
  );
}

export function IconeCronometro({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <circle cx="24" cy="27" r="15" />
      <path d="M19 6h10M24 6v6M37 13l3-3" />
      <path d="M24 27l6-7" className="motion-safe:animate-brilho" />
    </svg>
  );
}

export function IconeConcluido({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <rect x="10" y="9" width="28" height="33" rx="4" />
      <path d="M18 9V6h12v3" />
      <path d="M17 26l5 5 9-10" className="motion-safe:animate-brilho" />
    </svg>
  );
}

export function IconeTrofeu({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" {...TRACO}>
      <path d="M15 7h18v12a9 9 0 0 1-18 0V7zM15 11H8c0 7 3 10 8 10M33 11h7c0 7-3 10-8 10M24 28v8M16 42h16M19 36h10v6H19z" />
      <path d="M24 12v8" className="motion-safe:animate-brilho" />
    </svg>
  );
}

// Barras subindo com uma linha de evolução, para a tela de estatísticas.
export function IlustracaoDesempenho({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 260 160" className={className} aria-hidden="true">
      <circle cx="132" cy="80" r="68" className="fill-accent/10 motion-safe:animate-brilho" />
      <path d="M30 142h200" className="stroke-border" strokeWidth="3" strokeLinecap="round" />
      {[[48, 98, 44], [88, 80, 62], [128, 90, 52], [168, 56, 86]].map(([x, y, h], i) => (
        <rect key={x} x={x} y={y} width="26" height={h} rx="5" style={{ animationDelay: `${i * -0.5}s` }} className={`origin-bottom [transform-box:fill-box] motion-safe:animate-crescer ${i === 3 ? 'fill-accent' : 'fill-surface2 stroke-border'}`} strokeWidth="2" />
      ))}
      <g className="motion-safe:animate-flutuar">
        <path d="M50 76l48-22 40 12 52-40" className="fill-none stroke-green" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {[[50, 76], [98, 54], [138, 66], [190, 26]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="6" className="fill-surface stroke-green" strokeWidth="3" />
        ))}
      </g>
      <path d="M222 56v12M216 62h12" className="stroke-accent motion-safe:animate-brilho [animation-delay:-2s]" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Carteirinha do aluno, para a tela de perfil.
export function IlustracaoPerfil({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 260 160" className={className} aria-hidden="true">
      <circle cx="132" cy="80" r="68" className="fill-accent/10 motion-safe:animate-brilho" />
      <g className="motion-safe:animate-flutuar">
        <rect x="52" y="34" width="156" height="98" rx="12" className="fill-surface stroke-border" strokeWidth="2" />
        <rect x="112" y="24" width="36" height="18" rx="5" className="fill-accent" />
        <circle cx="90" cy="76" r="20" className="fill-accent/25 stroke-accent" strokeWidth="2" />
        <circle cx="90" cy="70" r="7" className="fill-accent" />
        <path d="M77 89c3-8 23-8 26 0" className="fill-accent" />
        <rect x="122" y="62" width="68" height="8" rx="4" className="fill-text-base" />
        <rect x="122" y="78" width="48" height="6" rx="3" className="fill-border" />
        <rect x="122" y="90" width="58" height="6" rx="3" className="fill-border" />
        <rect x="70" y="111" width="120" height="7" rx="3.5" className="fill-surface2" />
        <rect x="70" y="111" width="82" height="7" rx="3.5" className="origin-left [transform-box:fill-box] fill-green motion-safe:animate-preencher" />
      </g>
      <g className="motion-safe:animate-flutuar [animation-delay:-3s]">
        <circle cx="206" cy="42" r="16" className="fill-green" />
        <path d="M199 42l5 5 9-10" className="fill-none stroke-surface" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path d="M40 46v12M34 52h12" className="stroke-accent motion-safe:animate-brilho" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Alvo com o lápis chegando ao centro, para a tela de novo simulado.
export function IlustracaoFoco({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 260 160" className={className} aria-hidden="true">
      <circle cx="124" cy="82" r="68" className="fill-accent/10 motion-safe:animate-brilho" />
      <circle cx="124" cy="82" r="56" className="fill-surface stroke-border" strokeWidth="2" />
      <circle cx="124" cy="82" r="38" className="fill-accent/25 stroke-accent" strokeWidth="2" />
      <circle cx="124" cy="82" r="20" className="fill-surface stroke-border" strokeWidth="2" />
      <circle cx="124" cy="82" r="7" className="fill-green" />
      <g className="motion-safe:animate-flutuar">
        <path d="M134 72l52-48 12 12-52 48-17 6z" className="fill-accent" />
        <path d="M186 24l5-5a5 5 0 0 1 7 0l5 5a5 5 0 0 1 0 7l-5 5z" className="fill-text-base" />
        <path d="M134 72l12 12-17 6z" className="fill-muted" />
      </g>
      <path d="M44 40v12M38 46h12" className="stroke-accent motion-safe:animate-brilho" strokeWidth="3" strokeLinecap="round" />
      <path d="M212 112v10M207 117h10" className="stroke-green motion-safe:animate-brilho [animation-delay:-2s]" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// Caderno aberto com o erro virando acerto, para o caderno de erros.
export function IlustracaoCaderno({ className = '' }: IconeProps) {
  return (
    <svg viewBox="0 0 260 160" className={className} aria-hidden="true">
      <circle cx="130" cy="80" r="68" className="fill-accent/10 motion-safe:animate-brilho" />
      <g className="motion-safe:animate-flutuar">
        <rect x="56" y="30" width="148" height="104" rx="10" className="fill-surface stroke-border" strokeWidth="2" />
        <path d="M130 30v104" className="stroke-border" strokeWidth="2" />
        {[50, 70, 90, 110].map((y) => (
          <path key={y} d={`M70 ${y}h46`} className="stroke-surface2" strokeWidth="6" strokeLinecap="round" />
        ))}
        <path d="M146 52l18 18M164 52l-18 18" className="stroke-red-500" strokeWidth="5" strokeLinecap="round" />
        <path d="M145 104l10 10 22-24" className="fill-none stroke-green" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="178" y="30" width="14" height="32" className="fill-accent" />
        <path d="M178 62l7-7 7 7z" className="fill-surface" />
      </g>
      <path d="M36 44v12M30 50h12" className="stroke-accent motion-safe:animate-brilho" strokeWidth="3" strokeLinecap="round" />
      <path d="M226 108v12M220 114h12" className="stroke-accent motion-safe:animate-brilho [animation-delay:-2s]" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
