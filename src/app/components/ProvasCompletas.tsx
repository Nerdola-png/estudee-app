'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useIniciarProvaCompleta, useProvasCompletas } from '@/hooks/use-prova-completa';

function formatarDuracao(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h${m.toString().padStart(2, '0')}`;
}

// Simular uma prova inteira: exclusivo dos planos pagos, não consome a cota semanal.
export function ProvasCompletas({ plano }: { plano: string }) {
  const router = useRouter();
  const pago = plano !== 'gratuito';
  const { data: provas, error, isPending } = useProvasCompletas(pago);
  const iniciar = useIniciarProvaCompleta();
  const [busca, setBusca] = useState('');
  const [escolhida, setEscolhida] = useState<string | null>(null);

  const filtradas = (provas ?? []).filter((prova) => prova.nome.toLowerCase().includes(busca.trim().toLowerCase()));
  const selecionada = provas?.find((prova) => prova.id === escolhida);

  const comecar = async () => {
    if (!selecionada) return;
    try {
      const sessao = await iniciar.mutateAsync(selecionada.id);
      router.push(`/estudar?sessao=${encodeURIComponent(sessao.sessao_id)}`);
    } catch {
      return;
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-border bg-surface p-5 md:p-7">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">Prova completa</p>
      <h2 className="text-lg font-semibold text-text-base">Simule uma prova inteira</h2>
      <p className="mt-1 text-sm text-muted">
        Todas as questões da prova, com cronômetro regressivo no tempo do edital, sem pausa e com o gabarito só no final. Não consome a sua cota semanal. O tempo é o total oficial, para referência: em algumas provas ele também inclui a discursiva ou redação.
      </p>

      {!pago ? (
        <p className="mt-4 rounded-lg border border-border bg-bg/50 p-3 text-sm text-muted">
          A prova completa é exclusiva dos planos Premium e Max.{' '}
          <Link href="/checkout/premium" className="font-medium text-accent underline">
            Conheça os planos
          </Link>
        </p>
      ) : isPending ? (
        <p className="mt-4 text-sm text-muted">Carregando provas…</p>
      ) : error ? (
        <p role="alert" className="mt-4 text-sm text-red-400">Não foi possível carregar as provas.</p>
      ) : provas.length === 0 ? (
        <p className="mt-4 rounded-lg border border-border bg-bg/50 p-3 text-sm text-muted">
          Ainda não há provas completas disponíveis. Elas aparecem aqui assim que todas as questões da prova e o tempo oficial estiverem cadastrados.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar prova por cargo, banca ou ano…"
            aria-label="Buscar prova"
            className="w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-text-base outline-none focus:border-accent"
          />
          <ul className="max-h-72 divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {filtradas.map((prova) => (
              <li key={prova.id}>
                <button
                  type="button"
                  aria-pressed={escolhida === prova.id}
                  onClick={() => setEscolhida(prova.id)}
                  className={`flex w-full flex-col gap-1 px-3 py-2.5 text-left transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    escolhida === prova.id ? 'bg-accent/10' : 'hover:bg-surface2'
                  }`}
                >
                  <span className="text-sm font-medium text-text-base">{prova.nome}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {prova.total_questoes} questões · {formatarDuracao(prova.duracao_minutos)}
                  </span>
                </button>
              </li>
            ))}
            {filtradas.length === 0 && <li className="px-3 py-3 text-sm text-muted">Nenhuma prova encontrada.</li>}
          </ul>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted">
              {selecionada
                ? `Você terá ${formatarDuracao(selecionada.duracao_minutos)} para ${selecionada.total_questoes} questões. O tempo começa ao iniciar.`
                : 'Escolha uma prova para começar.'}
            </p>
            <button
              type="button"
              onClick={comecar}
              disabled={!selecionada || iniciar.isPending}
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-bold text-bg transition-colors hover:bg-accent2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {iniciar.isPending ? 'Preparando prova…' : 'Iniciar prova completa →'}
            </button>
          </div>
          {iniciar.error && (
            <p role="alert" className="text-sm text-red-400">{iniciar.error.message}</p>
          )}
        </div>
      )}
    </section>
  );
}
