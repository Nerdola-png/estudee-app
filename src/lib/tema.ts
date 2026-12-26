// Tema claro ou escuro. Sem escolha do usuário vale o do sistema; a escolha fica em cookie para o
// script do <head> aplicar antes da primeira pintura, sem "piscar".

export type Tema = 'claro' | 'escuro';

export const COOKIE_TEMA = 'estudee-tema';
export const EVENTO_TEMA = 'estudee-tema-mudou';

const UM_ANO = 60 * 60 * 24 * 365;

// Roda no <head>, antes da hidratação.
export const SCRIPT_TEMA = `(function(){try{var m=document.cookie.match(/(?:^|; )${COOKIE_TEMA}=(claro|escuro)/);document.documentElement.dataset.tema=m?m[1]:(matchMedia('(prefers-color-scheme: light)').matches?'claro':'escuro');}catch(e){}})();`;

export function aplicarTema(tema: Tema) {
  document.cookie = `${COOKIE_TEMA}=${tema}; path=/; max-age=${UM_ANO}; SameSite=Lax`;
  document.documentElement.dataset.tema = tema;
  window.dispatchEvent(new Event(EVENTO_TEMA));
}

export function lerTema(): Tema {
  return document.documentElement.dataset.tema === 'claro' ? 'claro' : 'escuro';
}
