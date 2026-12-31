'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ClipboardList, Lock, Zap } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { ENTRADA } from '@/app/components/entrada';
import { IlustracaoCaderno } from '@/app/components/Ilustracoes';
import { CotaSemanalCard } from '@/app/components/CotaSemanalCard';
import { useIniciarRevisaoErros } from '@/hooks/use-caderno';
import { useCotaSemanal } from '@/hooks/use-cota';
import type { CadernoErros } from '@/schema/caderno';

const QUANTIDADE_PADRAO = 20;
const ATALHOS = [10, 20, 30, 40] as const;
const classeAtalho = (ativo: boolean) =>
  `min-w-14 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${ativo ? 'border-accent bg-accent/10 text-accent' : 'border-border text-text-base hover:border-muted'}`;

const OPCOES_GABARITO = [
  { agora: true, titulo: 'Logo após responder', detalhe: 'Veja se acertou na hora', Icone: Zap },
  { agora: false, titulo: 'Somente ao finalizar', detalhe: 'Tudo na tela de revisão', Icone: ClipboardList },
] as const;

export function PainelCaderno({ caderno }: { caderno: CadernoErros }) {
  const router = useRouter();
  const { data: cota, isError: erroCota } = useCotaSemanal();
  const iniciar = useIniciarRevisaoErros();
  const [materiaIds, setMateriaIds] = useState<number[]>([]);
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const [mostrarGabaritoAgora, setMostrarGabaritoAgora] = useState(true);

  // Nada marcado = todas as matérias.
  const noFiltro = materiaIds.length === 0
    ? caderno.total
    : caderno.materias.filter((m) => materiaIds.includes(m.id)).reduce((soma, m) => soma + m.total, 0);
  const maximo = cota ? Math.min(noFiltro, cota.maximo_agora) : 0;
  const quantidade = escolhida ?? Math.min(QUANTIDADE_PADRAO, maximo);
  const valida = Number.isInteger(quantidade) && quantidade >= 1 && quantidade <= maximo;

  const alternar = (id: number) => {
    setMateriaIds((atual) => (atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]));
    setEscolhida(null);
  };

  const revisar = async () => {
    try {
      const { sessao_id } = await iniciar.mutateAsync({ totalQuestoes: quantidade, materiaIds, mostrarGabaritoAgora });
      router.push(`/estudar?sessao=${encodeURIComponent(sessao_id)}`);
    } catch {
      // o erro aparece abaixo do botão
    }
  };

  return (
    <main className="bg-bg px-4 py-8 md:px-8 lg:h-screen lg:overflow-y-auto lg:px-10 [@media(max-height:920px)]:py-5">
      <div className="mx-auto max-w-7xl">
        <header className={`${ENTRADA} relative overflow-hidden rounded-2xl border border-border bg-surface px-6 py-5`}>
          <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-accent/15 blur-3xl motion-safe:animate-brilho" />
          <div className="relative flex items-center justify-between gap-6">
            <div>
              <p className="text-sm text-muted">Caderno de erros</p>
              <h1 className="mt-1 font-bebas text-4xl text-text-base xl:text-5xl">
                {caderno.total === 0 ? (
                  <>Seu caderno está <span className="text-accent">em branco</span></>
                ) : (
                  <>Você tem <span className="text-accent">{caderno.total.toLocaleString('pt-BR')} {caderno.total === 1 ? 'questão' : 'questões'}</span> para revisar</>
                )}
              </h1>
              <p className="mt-2 text-sm text-muted">
                O que você erra em simulados finalizados fica guardado aqui até você acertar.
              </p>
              {caderno.total === 0 && (
                <Link href="/filtros" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-accent px-5 text-sm font-semibold text-bg hover:bg-accent2">
                  Montar simulado
                </Link>
              )}
            </div>
            <IlustracaoCaderno className="hidden w-56 shrink-0 md:block [@media(max-height:920px)]:w-44" />
          </div>
        </header>

        {caderno.total > 0 && (
          <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)]">
            <section aria-label="O que revisar" className={`${ENTRADA} motion-safe:delay-100 rounded-2xl border border-border bg-surface p-5`}>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="font-bebas text-2xl tracking-wide text-text-base">Matérias</h2>
                {caderno.pode_revisar && (
                  <p className="text-[13px] text-muted">
                    {materiaIds.length === 0 ? 'Sem marcar nenhuma, entram todas.' : (
                      <button type="button" onClick={() => { setMateriaIds([]); setEscolhida(null); }} className="font-medium text-accent hover:underline">
                        Voltar para todas
                      </button>
                    )}
                  </p>
                )}
              </div>
              <ul className="mt-2 grid max-h-[38vh] grid-cols-2 gap-2 overflow-y-auto p-0.5 md:grid-cols-3">
                {caderno.materias.map((materia) => {
                  const conteudo = (
                    <>
                      <span className="font-bebas text-4xl leading-none tabular-nums text-accent">{materia.total}</span>
                      <span className="line-clamp-2 text-sm font-semibold leading-snug text-text-base">{materia.nome}</span>
                    </>
                  );
                  const classe = 'flex h-full items-center gap-3 rounded-xl border border-border p-3';

                  return (
                    <li key={materia.id}>
                      {caderno.pode_revisar ? (
                        <label className={`${classe} cursor-pointer transition-all duration-300 hover:-translate-y-0.5 has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent`}>
                          <input type="checkbox" className="sr-only" checked={materiaIds.includes(materia.id)} onChange={() => alternar(materia.id)} />
                          {conteudo}
                        </label>
                      ) : (
                        <div className={classe}>{conteudo}</div>
                      )}
                    </li>
                  );
                })}
              </ul>

              {caderno.pode_revisar && (
                <>
                  <div className="mt-4 border-t border-border pt-4">
                    <h2 className="font-bebas text-2xl tracking-wide text-text-base">Quantidade de questões</h2>
                    <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Quantidade de questões">
                      {ATALHOS.filter((n) => n < maximo).map((n) => (
                        <button key={n} type="button" aria-pressed={quantidade === n} onClick={() => setEscolhida(n)} className={classeAtalho(quantidade === n)}>{n}</button>
                      ))}
                      {maximo > 0 && (
                        <button type="button" aria-pressed={quantidade === maximo} onClick={() => setEscolhida(maximo)} className={classeAtalho(quantidade === maximo)}>
                          {maximo === noFiltro ? 'Todas' : 'Máximo'} ({maximo})
                        </button>
                      )}
                      <label className="ml-1 flex items-center gap-2 text-sm text-muted">
                        Outro número
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={maximo}
                          value={!cota || Number.isNaN(quantidade) ? '' : quantidade}
                          onChange={(e) => setEscolhida(e.target.value === '' ? Number.NaN : Math.trunc(Number(e.target.value)))}
                          className="w-24 rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-base outline-none focus:border-accent"
                        />
                      </label>
                    </div>
                    <p className="mt-2 text-[13px] text-muted">
                      {cota
                        ? maximo === 0 ? 'Sua cota de questões desta semana acabou.' : 'As erradas há mais tempo vêm primeiro.'
                        : erroCota ? 'Não foi possível carregar sua cota da semana.' : 'Carregando sua cota da semana…'}
                    </p>
                  </div>

                  <fieldset className="mt-4 border-t border-border pt-4">
                    <legend className="float-left mb-2 w-full font-bebas text-2xl tracking-wide text-text-base">Quando ver o gabarito</legend>
                    <div className="clear-both grid gap-3 sm:grid-cols-2">
                      {OPCOES_GABARITO.map(({ agora, titulo, detalhe, Icone }) => (
                        <label key={titulo} className="group flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-all duration-300 hover:-translate-y-0.5 has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                          <input type="radio" name="gabaritoRevisao" checked={mostrarGabaritoAgora === agora} onChange={() => setMostrarGabaritoAgora(agora)} className="sr-only" />
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent transition-transform duration-300 group-hover:scale-110">
                            <Icone className="size-5" aria-hidden="true" />
                          </span>
                          <span>
                            <span className="block text-sm font-semibold text-text-base">{titulo}</span>
                            <span className="block text-[13px] text-muted">{detalhe}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}
            </section>

            <aside className={`${ENTRADA} motion-safe:delay-200 flex flex-col gap-4`}>
              <section aria-labelledby="revisao" className="flex flex-1 flex-col rounded-2xl border border-border bg-surface p-5">
                <h2 id="revisao" className="font-bebas text-2xl tracking-wide text-text-base">Sua revisão</h2>
                {caderno.pode_revisar ? (
                  <>
                    <p className="mt-1 flex items-baseline gap-2">
                      <span className="font-bebas text-6xl leading-none tabular-nums text-accent">{valida ? quantidade : 0}</span>
                      <span className="text-sm text-muted">{quantidade === 1 ? 'questão' : 'questões'}</span>
                    </p>
                    <dl className="mt-3 divide-y divide-border">
                      {[
                        ['Matérias', materiaIds.length === 0 ? 'Todas' : caderno.materias.filter((m) => materiaIds.includes(m.id)).map((m) => m.nome).join(', ')],
                        ['Gabarito', mostrarGabaritoAgora ? 'A cada resposta' : 'Só no final'],
                      ].map(([rotulo, valor]) => (
                        <div key={rotulo} className="flex justify-between gap-3 py-2 text-sm">
                          <dt className="text-muted">{rotulo}</dt>
                          <dd className="line-clamp-2 text-right font-medium text-text-base">{valor}</dd>
                        </div>
                      ))}
                    </dl>
                    <Button
                      type="button"
                      onClick={() => void revisar()}
                      disabled={!valida || iniciar.isPending}
                      className="mt-auto h-11 w-full bg-accent font-semibold text-bg hover:bg-accent2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {iniciar.isPending ? 'Preparando revisão…' : 'Revisar erros'}
                    </Button>
                    {iniciar.error && <p role="alert" className="mt-3 text-sm text-red-500">{iniciar.error.message}</p>}
                  </>
                ) : (
                  <>
                    <Lock aria-hidden="true" className="mt-3 size-8 text-accent" />
                    <p className="mt-3 text-sm text-muted">Refazer as questões que você errou faz parte dos planos Premium e Max.</p>
                    <Link href="/checkout/premium" className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-bg hover:bg-accent2">
                      Conhecer o Premium
                    </Link>
                  </>
                )}
              </section>
              {caderno.pode_revisar && cota && <CotaSemanalCard cota={cota} />}
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
