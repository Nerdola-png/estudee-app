import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ENTRADA } from './entrada';
import { IconeExames, IconeJudiciaria, IconeOab, IconeVestibular, IlustracaoFoco } from './Ilustracoes';
import { NOME_DO_TIPO, type TipoSimulado } from '@/schema/simulado';

const TIPOS: { tipo: TipoSimulado; descricao: string; Icone: typeof IconeExames }[] = [
  { tipo: 'concurso', descricao: 'Carreiras jurídicas, policiais, bancárias e outras, por banca, cargo e matéria.', Icone: IconeJudiciaria },
  { tipo: 'vestibular', descricao: 'Questões de vestibulares de universidades.', Icone: IconeVestibular },
  { tipo: 'enem', descricao: 'As quatro áreas do conhecimento, com inglês ou espanhol.', Icone: IconeExames },
  { tipo: 'exame', descricao: 'OAB, Exame Nacional da Magistratura e outros exames nacionais.', Icone: IconeOab },
];

// Primeira etapa do novo simulado: o que o usuário quer estudar define os filtros da etapa seguinte.
export function EscolhaTipo() {
  return (
    <main className="bg-bg px-4 py-8 md:px-8 lg:h-screen lg:overflow-y-auto lg:px-10">
      <div className="mx-auto flex max-w-5xl flex-col justify-center lg:min-h-full">
        <header className={`${ENTRADA} flex items-center justify-between gap-6`}>
          <div>
            <p className="text-sm text-muted">Novo simulado · etapa 1 de 2</p>
            <h1 className="mt-1 font-bebas text-4xl text-text-base xl:text-5xl">
              O que você quer <span className="text-accent">estudar?</span>
            </h1>
          </div>
          <IlustracaoFoco className="hidden w-56 shrink-0 md:block" />
        </header>

        <ul className={`${ENTRADA} motion-safe:delay-100 mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface`}>
          {TIPOS.map(({ tipo, descricao, Icone }) => (
            <li key={tipo}>
              <Link
                href={`/filtros?tipo=${tipo}`}
                className="group flex min-h-24 items-center gap-5 px-5 py-4 transition-colors hover:bg-accent/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
              >
                <Icone className="size-12 shrink-0 text-accent transition-transform duration-300 motion-safe:group-hover:scale-110" />
                <span className="min-w-0 flex-1">
                  <span className="block font-bebas text-3xl tracking-wide text-text-base">{NOME_DO_TIPO[tipo]}</span>
                  <span className="block text-sm text-muted">{descricao}</span>
                </span>
                <ChevronRight className="size-6 shrink-0 text-muted transition-transform duration-300 group-hover:text-accent motion-safe:group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
