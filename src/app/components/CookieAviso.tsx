'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';

const COOKIE = 'estudee-cookies';
const EVENTO = 'estudee-cookies-mudou';
const UM_ANO = 60 * 60 * 24 * 365;

function assinar(callback: () => void) {
  window.addEventListener(EVENTO, callback);
  return () => window.removeEventListener(EVENTO, callback);
}

// Só aparece no navegador (no servidor o snapshot é "já visto"), evitando divergência na hidratação.
function precisaAvisar() {
  return !document.cookie.split('; ').some((c) => c === `${COOKIE}=ok`);
}

// Hoje o site usa apenas cookies necessários (login, tema e esta escolha), que não exigem consentimento:
// o aviso é informativo. Ao incluir análise ou publicidade, trocar por "Aceitar" e "Recusar" por categoria.
export function CookieAviso() {
  const visivel = useSyncExternalStore(assinar, precisaAvisar, () => false);

  if (!visivel) return null;

  const entendi = () => {
    document.cookie = `${COOKIE}=ok; path=/; max-age=${UM_ANO}; SameSite=Lax`;
    window.dispatchEvent(new Event(EVENTO));
  };

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-[60] flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 shadow-lg sm:left-6 sm:right-auto sm:max-w-md sm:flex-row sm:items-center sm:gap-4"
    >
      <p className="text-sm leading-relaxed text-muted">
        Usamos apenas cookies essenciais, para manter seu login e lembrar suas preferências.{' '}
        <Link href="/privacidade#cookies" className="font-medium text-accent underline">
          Saiba mais
        </Link>
      </p>
      <button
        type="button"
        onClick={entendi}
        className="shrink-0 rounded-lg bg-accent px-5 py-2.5 text-sm font-bold text-bg transition-colors hover:bg-accent2"
      >
        Entendi
      </button>
    </div>
  );
}
