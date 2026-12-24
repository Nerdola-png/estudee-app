'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

// Atrasos fixos (classes completas, para o Tailwind gerar cada uma).
const ATRASOS = ['delay-0', 'delay-100', 'delay-200', 'delay-300', 'delay-500'] as const;

interface RevealProps {
  children: ReactNode;
  /** Posição na escala de atrasos (0 a 4), para entradas em sequência. */
  atraso?: 0 | 1 | 2 | 3 | 4;
  className?: string;
}

// Entrada suave (sobe e aparece) quando o bloco entra na tela. Respeita "reduzir movimento".
export function Reveal({ children, atraso = 0, className = '' }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisivel(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${ATRASOS[atraso]} ${
        visivel ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}
