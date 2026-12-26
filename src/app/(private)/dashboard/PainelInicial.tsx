import Link from 'next/link';
import { ENTRADA } from '@/app/components/entrada';
import {
  IconeConcluido,
  IconeCronometro,
  IconeRelogio,
  IconeTrofeu,
  IlustracaoEstudo,
} from '@/app/components/Ilustracoes';
import { iconeDaProva, separarNome } from '@/app/components/prova';
import { ResumoDaSemana } from '@/app/components/CotaSemanal';
import type { CotaSemanal } from '@/schema/cota';
import type { Estatisticas } from '@/schema/estatisticas';
import type { ProvaCompleta } from '@/schema/prova-completa';

const MAXIMO_DE_MARCAS = 40;
const MATERIAS_EXIBIDAS = 6;
const SIMULADOS_EXIBIDOS = 3;


export interface PainelInicialProps {
  primeiroNome: string;
  saudacao: string;
  foco: string | null;
  sessaoEmAndamento: string | null;
  cota: CotaSemanal | null;
  estatisticas: Estatisticas;
  provas: ProvaCompleta[];
}

export function PainelInicial({ primeiroNome, saudacao, foco, sessaoEmAndamento, cota, estatisticas, provas }: PainelInicialProps) {
  const { resumo, materias, sessoes_recentes: recentes } = estatisticas;

  // materias vem ordenada do pior para o melhor aproveitamento.
  const melhor = [...materias].reverse().find((materia) => materia.acertos > 0);
  const numeros = [
    { rotulo: 'Tempo de estudo', Icone: IconeRelogio, valor: resumo.tempo_ativo_segundos > 0 ? formatarTempo(resumo.tempo_ativo_segundos) : '—' },
    { rotulo: 'Média por questão', Icone: IconeCronometro, valor: resumo.questoes > 0 ? formatarTempo(resumo.tempo_ativo_segundos / resumo.questoes) : '—' },
    { rotulo: 'Simulados finalizados', Icone: IconeConcluido, valor: resumo.sessoes.toLocaleString('pt-BR') },
    { rotulo: 'Sua melhor matéria', Icone: IconeTrofeu, valor: melhor?.materia ?? '—' },
  ];

  return (
    <main className="min-w-0 bg-bg px-5 py-8 sm:px-10 lg:h-screen lg:overflow-y-auto lg:px-12 lg:py-10 xl:px-16 lg:[@media(max-height:920px)]:py-6">
      <div className="grid max-w-[1440px] gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:gap-20">
        <div className="min-w-0">
          <div className={`${ENTRADA} relative overflow-hidden rounded-2xl border border-border bg-surface p-6 [@media(max-height:920px)]:p-5`}>
            <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-accent/15 blur-3xl motion-safe:animate-brilho" />
            <div className="relative flex items-center gap-4">
              <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">
            {saudacao}, {primeiroNome}{foco ? `. Seu foco é ${foco}.` : '.'}
          </p>
          <h1 className="mt-1 text-balance font-bebas text-4xl leading-none tracking-wide text-text-base xl:text-5xl">
            {sessaoEmAndamento ? (
              <>Seu simulado está <span className="text-accent">esperando você</span></>
            ) : (
              <>Qual prova você quer <span className="text-accent">treinar hoje?</span></>
            )}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href={sessaoEmAndamento ? `/estudar?sessao=${encodeURIComponent(sessaoEmAndamento)}` : '/filtros'}
              className="inline-flex min-h-11 items-center rounded-lg bg-accent px-6 text-sm font-bold text-bg transition-colors hover:bg-accent2"
            >
              {sessaoEmAndamento ? 'Continuar de onde parei' : 'Montar simulado'}
            </Link>
            {sessaoEmAndamento && <p className="text-sm text-muted">Suas respostas estão salvas.</p>}
          </div>

          {cota && <ResumoDaSemana cota={cota} />}
              </div>
              <IlustracaoEstudo className="hidden w-52 shrink-0 min-[1600px]:block 2xl:w-60" />
            </div>
          </div>

            <section aria-labelledby="ultimos" className={`${ENTRADA} motion-safe:delay-100 mt-6 [@media(max-height:920px)]:mt-4`}>
              <div className="flex items-baseline justify-between gap-3 border-b-2 border-text-base pb-2">
                <h2 id="ultimos" className="font-bebas text-3xl tracking-wide text-text-base">Últimos simulados</h2>
                {resumo.questoes > 0 && (
                  <p className="text-[13px] tabular-nums text-muted">{resumo.percentual}% de acerto em {resumo.questoes.toLocaleString('pt-BR')}</p>
                )}
              </div>
              {recentes.length === 0 ? (
                <p className="py-6 text-sm text-muted">Quando você terminar o primeiro simulado, o resultado aparece aqui.</p>
              ) : (
                <ul>
                  {recentes.slice(0, SIMULADOS_EXIBIDOS).map((sessao) => (
                    <li key={sessao.sessao_id} className="border-b border-border [@media(max-height:920px)]:[&:nth-child(n+3)]:hidden">
                      <Link href={`/resultado?sessao=${encodeURIComponent(sessao.sessao_id)}`} className="group block py-3 [@media(max-height:920px)]:py-2">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="font-semibold text-text-base">{sessao.acertos} de {sessao.total_questoes} certas</span>
                          <span className="text-[13px] tabular-nums text-muted">{formatarData(sessao.finalizada_em)}</span>
                        </span>
                        <span className="flex items-center justify-between gap-3">
                          <CartaoResposta acertos={sessao.acertos} total={sessao.total_questoes} />
                          <span className="shrink-0 text-[13px] font-medium text-accent group-hover:underline">Ver resultado</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
        </div>

        <div className="min-w-0">
            <section aria-labelledby="reforcar" className={`${ENTRADA} motion-safe:delay-150`}>
              <div className="flex items-baseline justify-between gap-3 border-b-2 border-text-base pb-2">
                <h2 id="reforcar" className="font-bebas text-3xl tracking-wide text-text-base">Onde reforçar</h2>
                <Link href="/estatisticas" className="text-[13px] font-medium text-accent hover:underline">Ver estatísticas</Link>
              </div>
              {materias.length === 0 ? (
                <p className="py-6 text-sm text-muted">As matérias em que você mais erra aparecem aqui depois do primeiro resultado.</p>
              ) : (
                <ul>
                  {materias.slice(0, MATERIAS_EXIBIDAS).map((materia) => (
                    <li key={materia.materia} className="border-b border-border py-3 [@media(max-height:920px)]:py-2.5">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-semibold text-text-base">{materia.materia}</span>
                        <span className="shrink-0 text-[13px] tabular-nums text-muted">{materia.acertos} de {materia.questoes}</span>
                      </span>
                      <span aria-hidden="true" className="mt-2 block h-2 overflow-hidden rounded-full bg-surface2">
                        <span className="block h-full origin-left bg-green motion-safe:animate-preencher" style={{ width: `${materia.percentual}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
        </div>
      </div>

      <div className="max-w-[1440px]">
        <dl className={`${ENTRADA} motion-safe:delay-200 mt-6 grid grid-cols-2 gap-y-4 border-y border-border py-4 md:grid-cols-4 md:divide-x md:divide-border [@media(max-height:920px)]:mt-6 [@media(max-height:920px)]:py-3`}>
          {numeros.map(({ rotulo, valor, Icone }) => (
            <div key={rotulo} className="group flex min-w-0 items-center gap-3 md:px-6 md:first:pl-0">
              <Icone className="size-10 shrink-0 text-accent transition-transform duration-300 group-hover:scale-110" />
              <div className="min-w-0">
                <dt className="truncate text-[13px] text-muted">{rotulo}</dt>
                <dd className="truncate font-bebas text-2xl leading-tight min-[1600px]:text-3xl tracking-wide tabular-nums text-text-base">{valor}</dd>
              </div>
            </div>
          ))}
        </dl>

        {provas.length > 0 && (
          <section aria-labelledby="provas" className={`${ENTRADA} motion-safe:delay-300 mt-6 [@media(max-height:920px)]:mt-4`}>
            <div className="flex items-baseline justify-between gap-3 border-b-2 border-text-base pb-2">
              <h2 id="provas" className="font-bebas text-3xl tracking-wide text-text-base">Provas inteiras para treinar</h2>
              <Link href="/filtros?prova=#prova-completa" className="text-[13px] font-medium text-accent hover:underline">Ver todas</Link>
            </div>
            <ul className="mt-3 grid gap-3 lg:grid-cols-2">
              {provas.map((prova) => {
                const Icone = iconeDaProva(prova.nome);
                const { titulo, origem } = separarNome(prova.nome);
                return (
                  <li key={prova.id} className="min-w-0 [@media(max-height:920px)]:[&:nth-child(n+3)]:hidden">
                    <Link
                      href={`/filtros?prova=${encodeURIComponent(prova.id)}#prova-completa`}
                      title={prova.nome}
                      className="group flex items-center gap-4 rounded-xl border border-border bg-surface p-3 transition-all duration-300 hover:-translate-y-1 hover:border-accent/40"
                    >
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                        <Icone className="size-8 text-accent transition-transform duration-300 group-hover:scale-110" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-text-base">{titulo}</span>
                        <span className="block truncate text-[13px] tabular-nums text-muted">
                          {origem ? `${origem} · ` : ''}{prova.total_questoes} questões · {formatarTempo(prova.duracao_minutos * 60)}
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] font-medium text-accent group-hover:underline">Simular</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

// Proporção de acertos desenhada como um cartão-resposta (não representa a ordem das questões).
function CartaoResposta({ acertos, total }: { acertos: number; total: number }) {
  const marcas = Math.min(total, MAXIMO_DE_MARCAS);
  const preenchidas = total > 0 ? Math.round((acertos / total) * marcas) : 0;
  return (
    <span aria-hidden="true" className="my-2 flex flex-wrap gap-1">
      {Array.from({ length: marcas }, (_, i) => (
        <span key={i} className={`size-3 rounded-full border ${i < preenchidas ? 'border-green bg-green' : 'border-muted/60'}`} />
      ))}
    </span>
  );
}

function formatarData(data: string | null) {
  return data ? new Date(data).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : 'sem data';
}

function formatarTempo(segundos: number) {
  const total = Math.round(segundos);
  if (total < 60) return `${total} s`;
  const minutos = Math.floor(total / 60);
  if (minutos < 60) return total % 60 && minutos < 10 ? `${minutos} min ${total % 60} s` : `${minutos} min`;
  return `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`;
}
