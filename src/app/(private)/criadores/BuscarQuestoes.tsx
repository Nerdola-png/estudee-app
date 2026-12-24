'use client';

import { useState } from 'react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { useBuscaQuestoes, useProvasCriadores } from '@/hooks/use-criadores';
import type { FiltroBusca } from '@/schema/criadores';

const VAZIO: FiltroBusca = { texto: '', provaId: '', numero: '', semComentario: false };

export function BuscarQuestoes({ onAbrir }: { onAbrir: (codigo: string) => void }) {
  const [campos, setCampos] = useState<FiltroBusca>(VAZIO);
  const [filtro, setFiltro] = useState<FiltroBusca | null>(null);
  const { data: provas } = useProvasCriadores();
  const { data: busca, error, isFetching } = useBuscaQuestoes(filtro);
  const podeBuscar = Boolean(campos.texto.trim() || campos.provaId);

  return (
    <div>
      <form
        onSubmit={(evento) => {
          evento.preventDefault();
          if (podeBuscar) setFiltro(campos);
        }}
        className="mb-4 space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <label className="block text-sm text-muted">
          Prova
          <select
            value={campos.provaId}
            onChange={(evento) => setCampos({ ...campos, provaId: evento.target.value, numero: '' })}
            className="mt-1 block w-full rounded-lg border border-border bg-bg p-2 text-sm text-text-base"
          >
            <option value="">Todas as provas</option>
            {provas?.map((prova) => (
              <option key={prova.id} value={prova.id}>
                {prova.nome} ({prova.total} questões, {prova.sem_comentario} sem comentário)
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-3">
          <Input
            aria-label="Número na prova"
            inputMode="numeric"
            placeholder="Nº na prova"
            disabled={!campos.provaId}
            value={campos.numero}
            onChange={(evento) => setCampos({ ...campos, numero: evento.target.value.replace(/\D/g, '').slice(0, 3) })}
            className="w-32"
          />
          <Input
            aria-label="Trecho da questão"
            placeholder="Trecho do enunciado, alternativa ou texto de apoio"
            value={campos.texto}
            onChange={(evento) => setCampos({ ...campos, texto: evento.target.value })}
            className="min-w-60 flex-1"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={campos.semComentario}
              onChange={(evento) => setCampos({ ...campos, semComentario: evento.target.checked })}
            />
            Só as que estão sem comentário
          </label>
          <Button type="submit" disabled={!podeBuscar} className="bg-accent text-bg hover:bg-accent2">Buscar</Button>
        </div>
      </form>

      {isFetching && <p className="text-sm text-muted">Buscando…</p>}
      {error && <p role="alert" className="text-sm text-red-400">Não foi possível buscar.</p>}
      {busca && (
        <>
          <p className="mb-2 text-sm text-muted">
            {busca.total.toLocaleString('pt-BR')} encontradas
            {busca.total > busca.questoes.length && `; mostrando as primeiras ${busca.questoes.length}`}
          </p>
          <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
            {busca.questoes.map((questao) => (
              <li key={questao.codigo}>
                <button type="button" onClick={() => onAbrir(questao.codigo)} className="block w-full px-4 py-3 text-left hover:bg-surface2">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
                    {questao.codigo}
                    {questao.numero !== null && ` · nº ${questao.numero}`}
                    {!questao.comentada && ' · sem comentário'}
                    {!questao.ativo && ' · desativada'}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-sm text-text-base">{questao.trecho}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
