'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChartColumn, House, NotebookPen, PencilLine, Settings, Wrench } from 'lucide-react';
import { Logo } from '@/app/components/Logo';
import { LogoutButton } from '@/app/components/LogoutButton';
import { ThemeToggle } from '@/app/components/ThemeToggle';

export interface PerfilDaBarra {
  nome: string;
  sobrenome: string;
  fotoUrl: string | null;
  plano: string;
  local: string | null;
}

export function BarraLateral({ perfil, criador, gratuito }: { perfil: PerfilDaBarra; criador: boolean; gratuito: boolean }) {
  const caminho = usePathname();
  const iniciais = `${perfil.nome[0] ?? ''}${perfil.sobrenome[0] ?? ''}`.toUpperCase() || 'U';
  const itens = [
    { href: '/dashboard', Icone: House, rotulo: 'Início' },
    { href: '/filtros', Icone: PencilLine, rotulo: 'Novo simulado' },
    { href: '/caderno-de-erros', Icone: NotebookPen, rotulo: 'Caderno de erros' },
    { href: '/estatisticas', Icone: ChartColumn, rotulo: 'Estatísticas' },
    ...(criador ? [{ href: '/criadores', Icone: Wrench, rotulo: 'Criadores' }] : []),
  ];

  return (
    <aside className="flex flex-col gap-5 border-b border-border bg-surface px-4 py-5 md:sticky md:top-0 md:h-screen md:overflow-y-auto md:border-b-0 md:border-r md:py-7">
      <Link href="/" className="px-3">
        <Logo size="md" />
      </Link>

      <div className="flex items-center gap-4 px-3 md:mt-4 md:flex-col md:items-start md:gap-3">
        <Link href="/perfil" aria-label="Abrir configurações do perfil" className="shrink-0 rounded-full outline-offset-4">
          {perfil.fotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={perfil.fotoUrl} alt="" width={88} height={88} className="size-14 rounded-full object-cover ring-2 ring-accent md:size-[88px]" />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-full bg-accent font-bebas text-2xl tracking-wide text-bg md:size-[88px] md:text-4xl">
              {iniciais}
            </span>
          )}
        </Link>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-text-base">{perfil.nome} {perfil.sobrenome}</p>
          <p className="truncate text-[13px] text-muted">Plano {perfil.plano}</p>
          {perfil.local && <p className="truncate text-[13px] text-muted">{perfil.local}</p>}
          <Link href="/perfil" className="mt-1 inline-flex min-h-8 items-center gap-1.5 text-[13px] font-medium text-accent hover:underline">
            <Settings aria-hidden="true" className="size-3.5" />
            Configurar perfil
          </Link>
        </div>
      </div>

      <nav aria-label="Principal" className="grid grid-cols-2 gap-1 md:flex md:flex-col md:border-t md:border-border md:pt-4">
        {itens.map(({ href, Icone, rotulo }) => (
          <Link
            key={href}
            href={href}
            aria-current={caminho === href ? 'page' : undefined}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:bg-surface2 hover:text-text-base aria-[current=page]:bg-accent aria-[current=page]:font-semibold aria-[current=page]:text-bg"
          >
            <Icone aria-hidden="true" className="size-[18px]" />
            {rotulo}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col items-start gap-3 px-3 md:mt-auto">
        {gratuito && (
          <Link href="/checkout/premium" className="text-[13px] font-medium text-muted hover:text-accent">Conhecer Premium</Link>
        )}
        <div className="flex w-full items-center justify-between gap-3">
          <ThemeToggle />
          <LogoutButton />
        </div>
      </div>
    </aside>
  );
}
