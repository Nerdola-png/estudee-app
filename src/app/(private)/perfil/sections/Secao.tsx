import type { LucideIcon } from 'lucide-react';

// Bloco das configurações: ícone, título e uma linha de explicação.
export function Secao({ Icone, titulo, descricao, children }: {
  Icone: LucideIcon;
  titulo: string;
  descricao: string;
  children: React.ReactNode;
}) {
  return (
    <section className="group flex flex-col rounded-2xl border border-border bg-surface p-5 [@media(max-height:820px)]:p-3.5">
      <div className="mb-4 flex items-center gap-3 [@media(max-height:820px)]:mb-2">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent transition-transform duration-300 group-hover:scale-110">
          <Icone className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-bebas text-2xl leading-tight tracking-wide text-text-base">{titulo}</h2>
          <p className="text-[13px] leading-5 text-muted [@media(max-height:820px)]:hidden">{descricao}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-center">{children}</div>
    </section>
  );
}
