import Link from 'next/link';
import { ENTRADA } from '@/app/components/entrada';
import {
  IconeConcluido,
  IconeCronometro,
  IconeExames,
  IconeRelogio,
  IlustracaoDesempenho,
} from '@/app/components/Ilustracoes';
import type { Estatisticas } from '@/schema/estatisticas';

const MARCAS_NO_CARTAO = 40;

function formatarTempo(segundos: number) {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  return horas > 0 ? `${horas} h ${minutos} min` : `${minutos} min`;
}

export function PainelEstatisticas({ estatisticas }: { estatisticas: Estatisticas }) {
  const { resumo, materias, sessoes_recentes } = estatisticas;
  const foco = materias[0];
  const temDados = resumo.sessoes > 0;
  const media = resumo.questoes > 0 ? Math.round(resumo.tempo_ativo_segundos / resumo.questoes) : 0;
  const numeros = [
    { rotulo: 'Questões respondidas', valor: resumo.questoes.toLocaleString('pt-BR'), Icone: IconeExames },
    { rotulo: 'Simulados finalizados', valor: resumo.sessoes.toLocaleString('pt-BR'), Icone: IconeConcluido },
    { rotulo: 'Tempo de estudo', valor: formatarTempo(resumo.tempo_ativo_segundos), Icone: IconeRelogio },
    { rotulo: 'Média por questão', valor: `${media.toLocaleString('pt-BR')} s`, Icone: IconeCronometro },
  ];

  return (
    <main className="bg-bg px-4 py-8 md:px-8 lg:h-screen lg:overflow-y-auto lg:px-10 [@media(max-height:920px)]:py-5">
      <div className="mx-auto max-w-6xl">
        <header className={`${ENTRADA} relative overflow-hidden rounded-2xl border border-border bg-surface px-6 py-5`}>
          <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-accent/15 blur-3xl motion-safe:animate-brilho" />
          <div className="relative flex items-center justify-between gap-6">
            <div>
              <p className="text-sm text-muted">Estatísticas</p>
              <h1 className="mt-1 font-bebas text-4xl text-text-base xl:text-5xl">
                {temDados ? (
                  <>Você acertou <span className="text-accent">{resumo.percentual}%</span> até aqui</>
                ) : (
                  <>Seu histórico começa no <span className="text-accent">primeiro simulado</span></>
                )}
              </h1>
              <p className="mt-2 text-sm text-muted">
                {temDados ? (
                  <>
                    {resumo.acertos.toLocaleString('pt-BR')} de {resumo.questoes.toLocaleString('pt-BR')} questões certas.
                    {foco && <> Comece por <strong className="text-text-base">{foco.materia}</strong>, sua menor taxa de acerto.</>}
                  </>
                ) : (
                  'Finalize um simulado para acompanhar seu desempenho por matéria.'
                )}
              </p>
              {!temDados && (
                <Link href="/filtros" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-bg hover:bg-accent2">
                  Montar simulado
                </Link>
              )}
            </div>
            <IlustracaoDesempenho className="hidden w-56 shrink-0 md:block [@media(max-height:920px)]:w-44" />
          </div>
        </header>

        {temDados && (
          <>
            <dl className={`${ENTRADA} motion-safe:delay-100 mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4`}>
              {numeros.map(({ rotulo, valor, Icone }) => (
                <div key={rotulo} className="group flex min-w-0 items-center gap-3 rounded-xl border border-border bg-surface p-4 transition-transform duration-300 hover:-translate-y-1">
                  <Icone className="size-10 shrink-0 text-accent transition-transform duration-300 group-hover:scale-110" />
                  <div className="min-w-0">
                    <dt className="truncate text-[13px] text-muted">{rotulo}</dt>
                    <dd className="truncate font-bebas text-3xl leading-tight tracking-wide tabular-nums text-text-base">{valor}</dd>
                  </div>
                </div>
              ))}
            </dl>

            <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] [@media(max-height:920px)]:mt-4">
              <section aria-labelledby="materias" className={`${ENTRADA} motion-safe:delay-150`}>
                <div className="flex items-baseline justify-between gap-3 border-b-2 border-text-base pb-2">
                  <h2 id="materias" className="font-bebas text-2xl tracking-wide text-text-base">Por matéria</h2>
                  <p className="text-[13px] text-muted">Da menor taxa para a maior</p>
                </div>
                <ul className="max-h-[52vh] divide-y divide-border overflow-y-auto pr-2">
                  {materias.map((item) => (
                    <li key={item.materia} className="py-2.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="min-w-0 truncate text-sm font-semibold text-text-base">{item.materia}</span>
                        <span className="shrink-0 text-[13px] tabular-nums text-muted">
                          {item.acertos} de {item.questoes} · {item.percentual}% · {Math.round(item.tempo_medio_segundos).toLocaleString('pt-BR')} s
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface2">
                        <span
                          className={`block h-full origin-left motion-safe:animate-preencher ${item.percentual >= 80 ? 'bg-green' : item.percentual >= 60 ? 'bg-accent' : 'bg-red-500'}`}
                          style={{ width: `${item.percentual}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </section>

              <section aria-labelledby="recentes" className={`${ENTRADA} motion-safe:delay-200`}>
                <h2 id="recentes" className="border-b-2 border-text-base pb-2 font-bebas text-2xl tracking-wide text-text-base">Simulados recentes</h2>
                <ul className="max-h-[52vh] divide-y divide-border overflow-y-auto pr-2">
                  {sessoes_recentes.map((sessao) => (
                    <li key={sessao.sessao_id}>
                      <Link href={`/resultado?sessao=${encodeURIComponent(sessao.sessao_id)}`} className="group block py-3">
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="text-sm font-semibold text-text-base">{sessao.acertos} de {sessao.total_questoes} certas</span>
                          <span className="text-[13px] tabular-nums text-muted">
                            {sessao.finalizada_em
                              ? new Date(sessao.finalizada_em).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
                              : 'Sem data'}
                          </span>
                        </span>
                        <span className="mt-2 flex items-end justify-between gap-3">
                          <span className="flex flex-wrap gap-1" aria-hidden="true">
                            {Array.from({ length: Math.min(sessao.total_questoes, MARCAS_NO_CARTAO) }, (_, i) => (
                              <span key={i} className={`size-2 rounded-full ${i < sessao.acertos ? 'bg-green' : 'border border-muted/50'}`} />
                            ))}
                          </span>
                          <span className="shrink-0 text-[13px] font-medium text-accent group-hover:underline">Ver resultado</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
