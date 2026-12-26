'use client';

import { useState } from 'react';
import { ENTRADA } from '@/app/components/entrada';
import { iconeDaProva, separarNome } from '@/app/components/prova';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useIniciarProvaCompleta, useProvasCompletas } from '@/hooks/use-prova-completa';
import type { Idioma } from '@/schema/prova-completa';
import { NOME_DO_TIPO, type TipoSimulado } from '@/schema/simulado';

const IDIOMAS: { valor: Idioma; nome: string }[] = [
  { valor: 'ingles', nome: 'Inglês' },
  { valor: 'espanhol', nome: 'Espanhol' },
];

function formatarDuracao(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h${m.toString().padStart(2, '0')}`;
}

// Simular uma prova inteira: exclusivo dos planos pagos, não consome a cota semanal.
export function ProvasCompletas({ plano, tipo }: { plano: string; tipo: TipoSimulado | null }) {
  const router = useRouter();
  const pago = plano !== 'gratuito';
  const { data: todas, error, isPending } = useProvasCompletas(pago);
  const iniciar = useIniciarProvaCompleta();
  // Sem tipo (link direto do painel), mostra todas.
  const provas = tipo ? todas?.filter((prova) => prova.categoria === tipo) : todas;
  const [busca, setBusca] = useState('');
  const provaDoLink = useSearchParams().get('prova');
  const [escolhida, setEscolhida] = useState<string | null>(provaDoLink || null);
  const filtradas = (provas ?? []).filter((prova) => prova.nome.toLowerCase().includes(busca.trim().toLowerCase()));
  const selecionada = provas?.find((prova) => prova.id === escolhida);
  const [idioma, setIdioma] = useState<Idioma | null>(null);
  const faltaIdioma = Boolean(selecionada?.idiomas) && !idioma;

  const comecar = async () => {
    if (!selecionada || faltaIdioma) return;
    try {
      const sessao = await iniciar.mutateAsync({
        provaId: selecionada.id,
        idioma: selecionada.idiomas ? (idioma ?? undefined) : undefined,
      });
      router.push(`/estudar?sessao=${encodeURIComponent(sessao.sessao_id)}`);
    } catch {
      return;
    }
  };

  return (
    <section id="prova-completa" className={`${ENTRADA} mt-4 grid flex-1 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)]`}>
      <div className="rounded-2xl border border-border bg-surface p-5">
        {!pago ? (
          <p className="text-sm text-muted">
            A prova completa é exclusiva dos planos Premium e Max.{' '}
            <Link href="/checkout/premium" className="font-medium text-accent underline">
              Conheça os planos
            </Link>
          </p>
        ) : isPending ? (
          <p className="text-sm text-muted">Carregando provas…</p>
        ) : error || !provas ? (
          <p role="alert" className="text-sm text-red-500">Não foi possível carregar as provas.</p>
        ) : provas.length === 0 ? (
          <p className="text-sm text-muted">
            Ainda não há provas completas {tipo ? `de ${NOME_DO_TIPO[tipo]}` : ''} disponíveis. Elas aparecem aqui assim que todas as questões da prova estiverem cadastradas.
          </p>
        ) : (
          <>
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar prova por cargo, banca ou ano…"
              aria-label="Buscar prova"
              className="h-11 w-full rounded-xl border border-border bg-bg px-3 text-sm text-text-base outline-none focus:border-accent"
            />
            <ul className="mt-3 grid max-h-[52vh] content-start gap-2 overflow-y-auto pr-1 min-[1600px]:grid-cols-2">
              {filtradas.map((prova) => {
                const Icone = iconeDaProva(prova.nome);
                const { titulo, origem } = separarNome(prova.nome);
                return (
                  <li key={prova.id} className="min-w-0">
                    <button
                      type="button"
                      aria-pressed={escolhida === prova.id}
                      title={prova.nome}
                      onClick={() => setEscolhida(prova.id)}
                      className={`group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                        escolhida === prova.id ? 'border-accent bg-accent/10' : 'border-border hover:border-accent/50'
                      }`}
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                        <Icone className="size-7 text-accent transition-transform duration-300 group-hover:scale-110" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-text-base">{titulo}</span>
                        <span className="block truncate text-[13px] tabular-nums text-muted">
                          {origem ? `${origem} · ` : ''}{prova.total_questoes} questões · {formatarDuracao(prova.duracao_minutos)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
              {filtradas.length === 0 && <li className="py-3 text-sm text-muted">Nenhuma prova encontrada.</li>}
            </ul>
          </>
        )}
      </div>

      <aside className="flex flex-col rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-bebas text-2xl tracking-wide text-text-base">Simule uma prova inteira</h2>
        <p className="mt-2 text-[13px] leading-5 text-muted">
          Todas as questões da prova, com cronômetro regressivo de 3 minutos por questão, sem pausa e com o gabarito só no final. Não consome a sua cota semanal.
        </p>
        {selecionada ? (
          <div className="mt-4 border-t border-border pt-4">
            <p className="text-sm font-semibold text-text-base">{separarNome(selecionada.nome).titulo}</p>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="font-bebas text-6xl leading-none tabular-nums text-accent">{formatarDuracao(selecionada.duracao_minutos)}</span>
              <span className="text-sm text-muted">para {selecionada.total_questoes} questões</span>
            </p>
            {selecionada.idiomas && (
              <fieldset className="mt-4">
                <legend className="mb-2 text-[13px] text-muted">Língua estrangeira desta prova</legend>
                <div className="grid grid-cols-2 gap-2">
                  {IDIOMAS.map(({ valor, nome }) => (
                    <label
                      key={valor}
                      className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border text-sm font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                        idioma === valor ? 'border-accent bg-accent/10 text-accent' : 'border-border text-text-base hover:border-accent/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="idioma"
                        value={valor}
                        checked={idioma === valor}
                        onChange={() => setIdioma(valor)}
                        className="sr-only"
                      />
                      {nome}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
        ) : (
          <p className="mt-4 border-t border-border pt-4 text-sm text-muted">Escolha uma prova na lista para começar.</p>
        )}
        {pago && (
          <button
            type="button"
            onClick={comecar}
            disabled={!selecionada || faltaIdioma || iniciar.isPending}
            className="mt-auto min-h-11 w-full rounded-lg bg-accent px-5 text-sm font-semibold text-bg transition-colors hover:bg-accent2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {iniciar.isPending ? 'Preparando prova…' : 'Iniciar prova completa'}
          </button>
        )}
        {iniciar.error && (
          <p role="alert" className="mt-3 text-sm text-red-500">{iniciar.error.message}</p>
        )}
      </aside>
    </section>
  );
}
