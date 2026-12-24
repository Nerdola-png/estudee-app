// Preferência de tema (claro, escuro ou automático pelo sistema), guardada em cookie para o
// script do <head> aplicar antes da primeira pintura, sem "piscar".

export type PreferenciaTema = 'claro' | 'escuro' | 'auto';

export const COOKIE_TEMA = 'estudee-tema';
export const EVENTO_TEMA = 'estudee-tema-mudou';

const UM_ANO = 60 * 60 * 24 * 365;

// Roda no <head>, antes da hidratação. Mantém a mesma lógica de resolverTema abaixo.
export const SCRIPT_TEMA = `(function(){try{var m=document.cookie.match(/(?:^|; )${COOKIE_TEMA}=(claro|escuro|auto)/);var p=m?m[1]:'auto';var r=p==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'claro':'escuro'):p;var d=document.documentElement;d.dataset.tema=r;d.dataset.temaPref=p;}catch(e){}})();`;

export function resolverTema(pref: PreferenciaTema): 'claro' | 'escuro' {
  if (pref !== 'auto') return pref;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'escuro';
}

export function aplicarTema(pref: PreferenciaTema) {
  document.cookie = `${COOKIE_TEMA}=${pref}; path=/; max-age=${UM_ANO}; SameSite=Lax`;
  document.documentElement.dataset.tema = resolverTema(pref);
  document.documentElement.dataset.temaPref = pref;
  window.dispatchEvent(new Event(EVENTO_TEMA));
}

export function lerPreferenciaTema(): PreferenciaTema {
  const pref = document.documentElement.dataset.temaPref;
  return pref === 'claro' || pref === 'escuro' ? pref : 'auto';
}
