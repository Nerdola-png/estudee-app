'use client';

import { useRef, useState } from 'react';
import { BuscarQuestoes } from './BuscarQuestoes';
import { ConferirQuestao } from './ConferirQuestao';
import { FilaReportes } from './FilaReportes';
import { StatCard } from '@/app/components/StatCard';
import { useResumoCriadores } from '@/hooks/use-criadores';

type Aba = 'conferir' | 'buscar' | 'reportes';

export default function CriadoresClient() {
  const { data: resumo, error } = useResumoCriadores();
  const [aba, setAba] = useState<Aba>('conferir');
  const [codigo, setCodigo] = useState<string | null>(null);
  // Comentário e texto da questão têm rascunhos independentes.
  const rascunhos = useRef({ comentario: false, texto: false });
  const limparRascunhos = () => { rascunhos.current = { comentario: false, texto: false }; };

  const podeSair = () =>
    !(rascunhos.current.comentario || rascunhos.current.texto)
    || window.confirm('Descartar as alterações que ainda não foram salvas?');

  const abrirQuestao = (novoCodigo: string) => {
    if (novoCodigo !== codigo && !podeSair()) return;
    if (novoCodigo !== codigo) limparRascunhos();
    setCodigo(novoCodigo);
    setAba('conferir');
  };

  const abas: { id: Aba; rotulo: string }[] = [
    { id: 'conferir', rotulo: 'Conferir questão' },
    { id: 'buscar', rotulo: 'Buscar' },
    { id: 'reportes', rotulo: `Erros reportados (${resumo?.reportes_abertos ?? '…'})` },
  ];
  const numero = (valor: number | undefined) => valor?.toLocaleString('pt-BR') ?? '…';

  return (
    <main className="min-h-screen bg-bg px-4 py-8 md:px-8 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">Acesso restrito</p>
            <h1 className="font-bebas text-4xl tracking-[0.08em] text-text-base md:text-5xl">Painel de criadores</h1>
          </div>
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
          <StatCard label="Sem comentário" value={numero(resumo?.sem_comentario)} hint="Questões ativas" />
          <StatCard label="Erros reportados" value={numero(resumo?.reportes_abertos)} hint="Em aberto" />
        </section>

        <nav className="mb-4 flex flex-wrap gap-2">
          {abas.map(({ id, rotulo }) => (
            <button
              key={id}
              type="button"
              aria-pressed={aba === id}
              onClick={() => setAba(id)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                aba === id ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted hover:text-text-base'
              }`}
            >
              {rotulo}
            </button>
          ))}
        </nav>

        {/* As abas ficam montadas para não perder a questão aberta, a busca nem o rascunho. */}
        <div hidden={aba !== 'conferir'}>
          <ConferirQuestao
            codigo={codigo}
            onCodigo={setCodigo}
            primeiraSemComentario={() => resumo?.primeira_sem_comentario && abrirQuestao(resumo.primeira_sem_comentario)}
            onRascunho={(tipo, pendente) => { rascunhos.current[tipo] = pendente; }}
            onDescartar={limparRascunhos}
            podeSair={podeSair}
          />
        </div>
        <div hidden={aba !== 'buscar'}>
          <BuscarQuestoes onAbrir={abrirQuestao} />
        </div>
        {aba === 'reportes' && <FilaReportes onAbrir={abrirQuestao} />}
      </div>
    </main>
  );
}
