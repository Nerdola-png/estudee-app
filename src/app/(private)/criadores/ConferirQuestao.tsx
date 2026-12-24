'use client';

import { useState } from 'react';
import { AlternativaQuestao, EnunciadoQuestao } from '@/app/components/QuestaoConteudo';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { useDefinirQuestaoAtiva, useQuestaoCriadores } from '@/hooks/use-criadores';
import { normalizarCodigo } from '@/schema/criadores';

export function ConferirQuestao() {
  const [digitado, setDigitado] = useState('');
  const [codigo, setCodigo] = useState<string | null>(null);
  const [marcada, setMarcada] = useState<string | null>(null);
  const [revelada, setRevelada] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const { data: questao, error, isFetching } = useQuestaoCriadores(codigo);
  const definirAtiva = useDefinirQuestaoAtiva();

  const abrir = (novoCodigo: string) => {
    setCodigo(novoCodigo);
    setDigitado(novoCodigo);
    setMarcada(null);
    setRevelada(false);
    setAviso(null);
    definirAtiva.reset();
  };

  const buscar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const novoCodigo = normalizarCodigo(digitado);
    if (!novoCodigo) {
      setAviso('Digite o número da questão, com até 5 dígitos.');
      return;
    }
    abrir(novoCodigo);
  };

  return (
    <section>
      <h2 className="mb-3 font-bebas text-3xl tracking-wide text-text-base">Conferir questão</h2>

      <form onSubmit={buscar} className="mb-4 flex flex-wrap items-center gap-3">
        <Input
          aria-label="Número da questão"
          inputMode="numeric"
          placeholder="Número, ex.: 2318"
          value={digitado}
          onChange={(evento) => setDigitado(evento.target.value)}
          className="w-52"
        />
        <Button type="submit" className="bg-accent text-bg hover:bg-accent2">Abrir</Button>
        <Button type="button" variant="outline" disabled={!questao?.anterior} onClick={() => questao?.anterior && abrir(questao.anterior)}>
          Anterior
        </Button>
        <Button type="button" variant="outline" disabled={!questao?.proxima} onClick={() => questao?.proxima && abrir(questao.proxima)}>
          Próxima
        </Button>
      </form>

      {aviso && <p role="alert" className="mb-4 text-sm text-red-400">{aviso}</p>}
      {isFetching && !questao && <p className="text-sm text-muted">Carregando questão…</p>}
      {error && <p role="alert" className="text-sm text-red-400">Não foi possível abrir a questão {codigo}. Confira o número.</p>}

      {questao && (
        <article className="rounded-xl border border-border bg-surface p-5 md:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
              Questão {questao.codigo} · {questao.materia}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
                questao.ativo ? 'bg-green/15 text-green' : 'bg-red-500/15 text-red-400'
              }`}>
                {questao.ativo ? 'Ativa' : 'Desativada'}
              </span>
              <Button
                type="button"
                variant="outline"
                disabled={definirAtiva.isPending}
                onClick={() => definirAtiva.mutate({ questaoId: questao.id, ativo: !questao.ativo })}
              >
                {questao.ativo ? 'Desativar' : 'Ativar'}
              </Button>
            </div>
          </div>

          <p className="mb-5 text-xs text-muted">
            Desativada, a questão sai dos novos simulados, e as provas completas que a usam deixam de aparecer.
            {questao.flags.length > 0 && ` Marcações: ${questao.flags.join(', ')}.`}
          </p>

          {definirAtiva.error && (
            <p role="alert" className="mb-4 text-sm text-red-400">{definirAtiva.error.message}</p>
          )}
          {questao.anulada && (
            <p className="mb-5 rounded-lg border border-accent/30 bg-accent/10 p-3 text-sm text-accent">
              Esta questão foi anulada originalmente pela banca. Responda para registrar seu acerto.
            </p>
          )}

          <EnunciadoQuestao questao={questao} />

          <div className="space-y-3">
            {questao.alternativas.map((alternativa) => (
              <AlternativaQuestao
                key={alternativa.key}
                letra={alternativa.key}
                texto={alternativa.texto}
                estado={
                  revelada && !questao.anulada && alternativa.key === questao.gabarito
                    ? 'correta'
                    : marcada === alternativa.key
                      ? revelada && !questao.anulada ? 'errada' : 'marcada'
                      : 'neutra'
                }
                disabled={revelada}
                onClick={() => setMarcada(alternativa.key)}
              />
            ))}
          </div>

          {revelada ? (
            <div className="mt-6 rounded-lg border border-border bg-bg/50 p-4">
              <p className="mb-2 text-xs uppercase tracking-[0.18em] text-muted">
                {questao.anulada ? 'Anulada pela banca' : `Gabarito ${questao.gabarito ?? 'não informado'}`} · Comentário
              </p>
              <p className="text-sm leading-7 text-text-base">{questao.justificativa ?? 'Sem comentário disponível.'}</p>
            </div>
          ) : (
            <Button type="button" onClick={() => setRevelada(true)} className="mt-6 bg-accent text-bg hover:bg-accent2">
              Ver gabarito e comentário
            </Button>
          )}
        </article>
      )}
    </section>
  );
}
