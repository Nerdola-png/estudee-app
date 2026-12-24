'use client';

import { usePathname } from 'next/navigation';
import { BarraLateral, type PerfilDaBarra } from './BarraLateral';

// Telas de concentração (simulado) e de senha ficam sem a navegação.
const SEM_BARRA = ['/estudar', '/auth'];

export function CascaPrivada({
  perfil,
  criador,
  gratuito,
  children,
}: {
  perfil: PerfilDaBarra;
  criador: boolean;
  gratuito: boolean;
  children: React.ReactNode;
}) {
  const caminho = usePathname();
  if (SEM_BARRA.some((prefixo) => caminho.startsWith(prefixo))) return children;

  return (
    <div className="grid flex-1 grid-cols-1 content-start bg-bg md:grid-cols-[248px_minmax(0,1fr)] md:content-stretch">
      <BarraLateral perfil={perfil} criador={criador} gratuito={gratuito} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
