'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ClipboardList, Zap } from 'lucide-react';
import { ENTRADA } from '@/app/components/entrada';
import { EscolhaTipo } from '@/app/components/EscolhaTipo';
import { IlustracaoFoco } from '@/app/components/Ilustracoes';
import { Button } from '@/app/components/ui/button';
import { MultiAutocomplete } from '@/app/components/ui/MultiAutocomplete';
import { CotaSemanalCard } from '@/app/components/CotaSemanalCard';
import { ProvasCompletas } from '@/app/components/ProvasCompletas';
import { SeletorQuantidade } from '@/app/components/SeletorQuantidade';
import { useCotaSemanal } from '@/hooks/use-cota';
import { useIniciarSessao, useOpcoesSimulado } from '@/hooks/use-quiz';
import { MINIMO_QUESTOES } from '@/schema/cota';
import type { Idioma } from '@/schema/prova-completa';
import { NOME_DO_TIPO, tipoSimuladoSchema, type TipoSimulado } from '@/schema/simulado';

const IDIOMAS: { valor: Idioma; nome: string }[] = [
  { valor: 'ingles', nome: 'Inglês' },
  { valor: 'espanhol', nome: 'Espanhol' },
];

export default function FiltrosPage() {
  return (
    <Suspense>
      <Etapas />
    </Suspense>
  );
}

function Etapas() {
  const parametros = useSearchParams();
  const tipo = tipoSimuladoSchema.safeParse(parametros.get('tipo')).data ?? null;
  // O painel leva direto a uma prova (?prova=), sem passar pela escolha do tipo.
  if (!tipo && parametros.get('prova') === null) return <EscolhaTipo />;
  return <NovoSimulado key={tipo ?? 'link'} tipo={tipo} />;
}

function NovoSimulado({ tipo }: { tipo: TipoSimulado | null }) {
  const router = useRouter();
  // Quem chega pelo painel escolhendo uma prova já cai na aba certa.
  const [aba, setAba] = useState<'montar' | 'prova'>(useSearchParams().get('prova') !== null ? 'prova' : 'montar');
  const { data: opcoes, error: erroOpcoes, isPending: carregandoOpcoes, refetch } = useOpcoesSimulado(tipo);
  const iniciarSessao = useIniciarSessao();
  const { data: cota, error: erroCota } = useCotaSemanal();
  const [bancaIds, setBancaIds] = useState<string[]>([]);
  const [materiaIds, setMateriaIds] = useState<string[]>([]);
  const [vestibulares, setVestibulares] = useState<string[]>([]);
  const [cargos, setCargos] = useState<string[]>([]);
  const [exames, setExames] = useState<string[]>([]);
  const [anos, setAnos] = useState<string[]>([]);
  const [escolaridades, setEscolaridades] = useState<string[]>([]);
  const [idioma, setIdioma] = useState<Idioma>('ingles');
  const [quantidadeEscolhida, setQuantidadeEscolhida] = useState<number | null>(null);
  const [mostrarGabaritoAgora, setMostrarGabaritoAgora] = useState(true);

  const bancaSelecionada = bancaIds
    .map((id) => opcoes?.bancas.find((item) => String(item.id) === id)?.nome)
    .filter((nome): nome is string => Boolean(nome))
    .join(', ') || 'Todas';
  const materiaSelecionada = materiaIds
    .map((id) => opcoes?.materias.find((item) => String(item.id) === id)?.nome)
    .filter((nome): nome is string => Boolean(nome))
    .join(', ') || 'Todas';
  const vestibularSelecionado = vestibulares
    .map((id) => opcoes?.vestibulares.find((item) => item.id === id)?.nome)
    .filter((nome): nome is string => Boolean(nome))
    .join(', ');
  const cargoSelecionado = cargos
    .map((id) => opcoes?.cargos.find((item) => item.id === id)?.nome)
    .filter((nome): nome is string => Boolean(nome))
    .join(', ');
  const exameSelecionado = exames
    .map((id) => opcoes?.exames.find((item) => item.id === id)?.nome)
    .filter((nome): nome is string => Boolean(nome))
    .join(', ');
  const escolaridadeSelecionada = escolaridades
    .map((id) => opcoes?.escolaridades.find((item) => item.id === id)?.nome)
    .filter((nome): nome is string => Boolean(nome))
    .join(', ');
  // Escolaridade só faz sentido onde há mais de um nível (hoje, concursos).
  const temEscolaridade = tipo === 'concurso' && (opcoes?.escolaridades.length ?? 0) > 1;
  const quantidade = quantidadeEscolhida ?? Math.min(20, cota?.maximo_agora ?? 20);
  const quantidadeValida = Boolean(cota) && Number.isInteger(quantidade) && quantidade >= MINIMO_QUESTOES && quantidade <= (cota?.maximo_agora ?? 0);
  const configuracao = [
    { rotulo: 'Estudar para', valor: tipo ? NOME_DO_TIPO[tipo] : '' },
    { rotulo: 'Banca', valor: tipo === 'concurso' ? bancaSelecionada : '' },
    { rotulo: tipo === 'enem' ? 'Área' : 'Matéria', valor: materiaSelecionada },
    { rotulo: 'Exame', valor: exameSelecionado },
    { rotulo: 'Língua', valor: tipo === 'enem' ? (IDIOMAS.find((item) => item.valor === idioma)?.nome ?? '') : '' },
    { rotulo: 'Cargo', valor: cargoSelecionado },
    { rotulo: 'Vestibular', valor: vestibularSelecionado },
    { rotulo: 'Ano', valor: [...anos].sort().join(', ') },
    { rotulo: 'Escolaridade', valor: escolaridadeSelecionada },
    { rotulo: 'Gabarito', valor: mostrarGabaritoAgora ? 'A cada resposta' : 'Só no final' },
  ].filter((item) => item.valor);

  const handleSubmit = async () => {
    if (!tipo) return;
    try {
      const sessao = await iniciarSessao.mutateAsync({
        tipo,
        totalQuestoes: quantidade,
        exames,
        idioma: tipo === 'enem' ? idioma : undefined,
        bancaIds: bancaIds.map(Number),
        materiaIds: materiaIds.map(Number),
        vestibulares,
        cargos,
        anos: anos.map(Number),
        escolaridades,
        mostrarGabaritoAgora,
      });
      router.push(`/estudar?sessao=${encodeURIComponent(sessao.sessao_id)}`);
    } catch {
      return;
    }
  };

  return (
    <main className="bg-bg px-4 py-8 md:px-8 lg:h-screen lg:overflow-y-auto lg:px-10 [@media(max-height:920px)]:py-5 [@media(max-height:820px)]:lg:py-3">
      <div className="mx-auto flex max-w-7xl flex-col lg:min-h-full">
        <header className={`${ENTRADA} relative overflow-hidden rounded-2xl border border-border bg-surface px-6 py-4 [@media(max-height:820px)]:py-2`}>
          <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-accent/15 blur-3xl motion-safe:animate-brilho" />
          <div className="relative flex items-center justify-between gap-6">
            <div>
              <p className="text-sm text-muted">
                {tipo ? (
                  <>
                    Novo simulado · etapa 2 de 2 · {NOME_DO_TIPO[tipo]}{' '}
                    <Link href="/filtros" className="ml-1 font-medium text-accent underline">Trocar</Link>
                  </>
                ) : 'Novo simulado'}
              </p>
              <h1 className="mt-1 font-bebas text-4xl text-text-base xl:text-5xl [@media(max-height:820px)]:text-3xl">
                Monte seu <span className="text-accent">treino</span>
              </h1>
              <div role="group" aria-label="Tipo de simulado" className="mt-3 inline-flex rounded-lg border border-border bg-bg p-1">
                {([['montar', 'Montar simulado'], ['prova', 'Prova completa']] as const).map(([valor, rotulo]) => (
                  <button
                    key={valor}
                    type="button"
                    aria-pressed={aba === valor}
                    onClick={() => (valor === 'montar' && !tipo ? router.push('/filtros') : setAba(valor))}
                    className={`min-h-9 rounded-md px-4 text-sm font-semibold transition-colors ${aba === valor ? 'bg-accent text-bg' : 'text-muted hover:text-text-base'}`}
                  >
                    {rotulo}
                  </button>
                ))}
              </div>
            </div>
            <IlustracaoFoco className="hidden w-56 shrink-0 md:block [@media(max-height:820px)]:w-36" />
          </div>
        </header>

        {aba === 'montar' ? (
          <div key="montar" className="mt-4 grid flex-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)] [@media(max-height:820px)]:mt-3">
            <section aria-label="Filtros do simulado" className={`${ENTRADA} motion-safe:delay-100 flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 [@media(max-height:820px)]:p-3`}>
              <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
                {tipo === 'concurso' && (
                  <MultiAutocomplete
                    label="Banca"
                    placeholder="Buscar bancas..."
                    emptyMessage="Nenhuma banca encontrada."
                    options={opcoes?.bancas ?? []}
                    selectedIds={bancaIds}
                    onChange={setBancaIds}
                    disabled={carregandoOpcoes || Boolean(erroOpcoes)}
                  />
                )}
                {tipo === 'concurso' && (
                  <MultiAutocomplete
                    label="Cargo"
                    placeholder="Ex.: Polícia Civil..."
                    emptyMessage="Ainda não há questões para esse cargo."
                    options={opcoes?.cargos ?? []}
                    selectedIds={cargos}
                    onChange={setCargos}
                    disabled={carregandoOpcoes || Boolean(erroOpcoes)}
                  />
                )}
                {tipo === 'vestibular' && (
                  <MultiAutocomplete
                    label="Vestibular"
                    placeholder="Buscar vestibulares..."
                    emptyMessage="Nenhum vestibular encontrado."
                    options={opcoes?.vestibulares ?? []}
                    selectedIds={vestibulares}
                    onChange={setVestibulares}
                    disabled={carregandoOpcoes || Boolean(erroOpcoes)}
                  />
                )}
                {tipo === 'exame' && (
                  <MultiAutocomplete
                    label="Exame"
                    placeholder="Ex.: OAB..."
                    emptyMessage="Nenhum exame encontrado."
                    options={opcoes?.exames ?? []}
                    selectedIds={exames}
                    onChange={setExames}
                    disabled={carregandoOpcoes || Boolean(erroOpcoes)}
                  />
                )}
                <MultiAutocomplete
                    label={tipo === 'enem' ? 'Área do conhecimento' : 'Matéria'}
                    placeholder="Buscar matérias..."
                    emptyMessage="Nenhuma matéria encontrada."
                    options={opcoes?.materias ?? []}
                    selectedIds={materiaIds}
                    onChange={setMateriaIds}
                    disabled={carregandoOpcoes || Boolean(erroOpcoes)}
                  />
                <MultiAutocomplete
                    label="Ano da prova"
                    placeholder="Ex.: 2025"
                    emptyMessage="Não há questões desse ano."
                    options={opcoes?.anos ?? []}
                    selectedIds={anos}
                    onChange={setAnos}
                    disabled={carregandoOpcoes || Boolean(erroOpcoes)}
                  />
                {temEscolaridade && (
                  <MultiAutocomplete
                    label="Escolaridade do cargo"
                    placeholder="Médio ou superior"
                    emptyMessage="Nenhum nível encontrado."
                    options={opcoes?.escolaridades ?? []}
                    selectedIds={escolaridades}
                    onChange={setEscolaridades}
                    disabled={carregandoOpcoes || Boolean(erroOpcoes)}
                  />
                )}
                {tipo === 'enem' && (
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium text-text-base">Língua estrangeira</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {IDIOMAS.map(({ valor, nome }) => (
                        <label key={valor} className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-border text-sm font-semibold text-text-base transition-colors hover:border-accent/50 has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:checked]:text-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                          <input type="radio" name="idiomaSimulado" checked={idioma === valor} onChange={() => setIdioma(valor)} className="sr-only" />
                          {nome}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
              </div>
              <p className="mt-2 text-[13px] text-muted">O que ficar em branco não filtra.</p>

              <div className="mt-4 space-y-2 border-t border-border pt-4">
                <h2 className="font-bebas text-2xl tracking-wide text-text-base">Quantidade de questões</h2>
                {cota ? (<SeletorQuantidade cota={cota} value={quantidade} onChange={setQuantidadeEscolhida} />) : (<p className="text-sm text-muted">{erroCota ? 'Não foi possível carregar sua cota da semana.' : 'Carregando sua cota da semana…'}</p>)}
              </div>

              <fieldset className="mt-4 border-t border-border pt-4">
                <legend className="float-left mb-2 w-full font-bebas text-2xl tracking-wide text-text-base">Quando ver o gabarito</legend>
                <div className="clear-both grid gap-3 sm:grid-cols-2">
                  <label className="group flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-all duration-300 hover:-translate-y-0.5 has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                    <input type="radio" name="gabaritoTiming" checked={mostrarGabaritoAgora} onChange={() => setMostrarGabaritoAgora(true)} className="sr-only" />
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent transition-transform duration-300 group-hover:scale-110">
                      <Zap className="size-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-text-base">Logo após responder</span>
                      <span className="block text-[13px] text-muted">Veja se acertou na hora</span>
                    </span>
                  </label>
                  <label className="group flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface p-3 transition-all duration-300 hover:-translate-y-0.5 has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                    <input type="radio" name="gabaritoTiming" checked={!mostrarGabaritoAgora} onChange={() => setMostrarGabaritoAgora(false)} className="sr-only" />
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent transition-transform duration-300 group-hover:scale-110">
                      <ClipboardList className="size-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-text-base">Somente ao finalizar</span>
                      <span className="block text-[13px] text-muted">Tudo na tela de revisão</span>
                    </span>
                  </label>
                </div>
              </fieldset>
            </section>

            <aside className={`${ENTRADA} motion-safe:delay-200 flex flex-col gap-4`}>
              <section aria-labelledby="resumo" className="flex flex-1 flex-col rounded-2xl border border-border bg-surface p-5">
                <h2 id="resumo" className="font-bebas text-2xl tracking-wide text-text-base">Seu simulado</h2>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="font-bebas text-6xl leading-none tabular-nums text-accent">{Number.isNaN(quantidade) ? 0 : quantidade}</span>
                  <span className="text-sm text-muted">questões</span>
                </p>
                <dl className="mt-3 divide-y divide-border">
                  {configuracao.map(({ rotulo, valor }) => (
                    <div key={rotulo} className="flex justify-between gap-3 py-2 text-sm">
                      <dt className="text-muted">{rotulo}</dt>
                      <dd className="line-clamp-2 text-right font-medium text-text-base">{valor}</dd>
                    </div>
                  ))}
                </dl>
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={carregandoOpcoes || Boolean(erroOpcoes) || !opcoes || !quantidadeValida || iniciarSessao.isPending}
                  className="mt-auto h-11 w-full bg-accent font-semibold text-bg hover:bg-accent2 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {carregandoOpcoes ? 'Carregando filtros…' : iniciarSessao.isPending ? 'Preparando simulado…' : 'Iniciar simulado'}
                </Button>

                {(erroOpcoes || iniciarSessao.error) && (
                  <div role="alert" className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-500">
                    {erroOpcoes
                      ? 'Não foi possível carregar os filtros do banco.'
                      : iniciarSessao.error?.message ?? 'Não foi possível iniciar o simulado.'}
                    {erroOpcoes && (
                      <button type="button" onClick={() => void refetch()} className="ml-2 underline">
                        Tentar novamente
                      </button>
                    )}
                  </div>
                )}
              </section>
              {cota && <CotaSemanalCard cota={cota} />}
            </aside>
          </div>
        ) : cota ? (
          <ProvasCompletas key="prova" plano={cota.plano} tipo={tipo} />
        ) : (
          <p className="mt-4 text-sm text-muted">{erroCota ? 'Não foi possível carregar seu plano.' : 'Carregando…'}</p>
        )}
      </div>
    </main>
  );
}
