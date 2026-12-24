'use client';

import Link from 'next/link';
import { ConferirQuestao } from './ConferirQuestao';
import { StatCard } from '@/app/components/StatCard';
import { useResumoCriadores } from '@/hooks/use-criadores';

export default function CriadoresClient() {
  const { data: resumo, error } = useResumoCriadores();
  const numero = (valor: number | undefined) => valor?.toLocaleString('pt-BR') ?? '…';

  return (
    <main className="min-h-screen bg-bg px-4 py-8 md:px-8 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">Acesso restrito</p>
            <h1 className="font-bebas text-4xl tracking-[0.08em] text-text-base md:text-5xl">Painel de criadores</h1>
          </div>
          <Link href="/dashboard" className="w-fit rounded-lg border border-border px-3 py-2 text-sm font-medium text-muted transition-colors hover:border-muted hover:text-text-base">
            Voltar ao início
          </Link>
        </header>

        {error && (
          <p role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-surface p-3 text-sm text-red-400">
            Não foi possível carregar os números do site.
          </p>
        )}

        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Usuários cadastrados" value={numero(resumo?.usuarios_total)} hint={`${numero(resumo?.usuarios_7_dias)} novos nos últimos 7 dias`} />
          <StatCard label="Online agora" value={numero(resumo?.online_agora)} hint="Com o site aberto nos últimos 5 minutos" accentValue />
          <StatCard label="Respondidas hoje" value={numero(resumo?.respondidas_hoje)} hint={`${numero(resumo?.respondidas_semana)} nesta semana`} />
          <StatCard label="Assinantes Premium" value={numero(resumo?.assinantes_premium)} hint="Assinaturas ativas" />
          <StatCard label="Assinantes Max" value={numero(resumo?.assinantes_max)} hint="Assinaturas ativas" />
          <StatCard label="Questões ativas" value={numero(resumo?.questoes_ativas)} hint={`${numero(resumo?.questoes_inativas)} desativadas`} />
        </section>

        <ConferirQuestao />
      </div>
    </main>
  );
}
