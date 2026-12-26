'use client';

import { usePathname } from 'next/navigation';
import { ThemeToggle } from './ThemeToggle';

// Telas sem barra lateral. A página inicial tem o botão no próprio cabeçalho.
const TELAS = ['/login', '/cadastro', '/termos', '/privacidade', '/estudar', '/auth'];

export function BotaoTemaFlutuante() {
  const caminho = usePathname();
  if (!TELAS.some((tela) => caminho.startsWith(tela))) return null;
  return <ThemeToggle className="fixed bottom-4 right-4 z-40 shadow-lg" />;
}
