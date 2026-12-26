'use client';

import { TextoFormatado } from '@/app/components/TextoFormatado';
import { useState } from 'react';
import { AlternativaQuestao, EnunciadoQuestao } from '@/app/components/QuestaoConteudo';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { useDefinirMateria, useDefinirQuestaoAtiva, useMaterias, useQuestaoCriadores } from '@/hooks/use-criadores';
import { normalizarCodigo } from '@/schema/criadores';
import { EditorComentario } from './EditorComentario';
import { EditorTexto } from './EditorTexto';

export function ConferirQuestao({
  codigo,
  onCodigo,
  primeiraSemComentario,
  onRascunho,
  onDescartar,
  podeSair,
}: {
  codigo: string | null;
  onCodigo: (codigo: string | null) => void;
  primeiraSemComentario: () => void;
  onRascunho: (tipo: 'comentario' | 'texto', pendente: boolean) => void;
  onDescartar: () => void;
  podeSair: () => boolean;
}) {
  const [digitado, setDigitado] = useState('');
  const [codigoVisto, setCodigoVisto] = useState(codigo);
  const [marcada, setMarcada] = useState<string | null>(null);
  const [revelada, setRevelada] = useState(false);
  const [sempreMostrar, setSempreMostrar] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const { data: questao, error, isFetching } = useQuestaoCriadores(codigo);
  const definirAtiva = useDefinirQuestaoAtiva();
  const definirMateria = useDefinirMateria();
  const { data: materias } = useMaterias();

  // A busca e a fila de reportes abrem questões por fora: ajusta a tela quando o código muda.
  if (codigo !== codigoVisto) {
    setCodigoVisto(codigo);
    setDigitado(codigo ?? '');
    setMarcada(null);
    setRevelada(sempreMostrar);
    setAviso(null);
  }

  const abrir = (novoCodigo: string | null) => {
    if (novoCodigo !== codigo && !podeSair()) return;
    if (novoCodigo !== codigo) {
      onDescartar();
      setEditandoId(null);
    }
    definirAtiva.reset();
    definirMateria.reset();
    setAviso(null);
    setDigitado(novoCodigo ?? '');
    onCodigo(novoCodigo);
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
        {codigo && (
          <Button type="button" variant="outline" onClick={() => abrir(null)}>
            Fechar
          </Button>
        )}
      </form>

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={sempreMostrar}
            onChange={(evento) => {
              setSempreMostrar(evento.target.checked);
              if (evento.target.checked) setRevelada(true);
            }}
          />
          Já abrir com gabarito e comentário
        </label>
        <Button
          type="button"
          variant="outline"
          disabled={Boolean(questao) && !questao?.proxima_sem_comentario}
          onClick={() => (questao ? abrir(questao.proxima_sem_comentario) : primeiraSemComentario())}
        >
          {questao ? 'Próxima sem comentário' : 'Abrir a primeira sem comentário'}
        </Button>
      </div>

      {aviso && <p role="alert" className="mb-4 text-sm text-red-400">{aviso}</p>}
      {isFetching && !questao && <p className="text-sm text-muted">Carregando questão…</p>}
      {error && <p role="alert" className="text-sm text-red-400">Não foi possível abrir a questão {codigo}. Confira o número.</p>}

      {questao && (
        <article className="rounded-xl border border-border bg-surface p-5 md:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
              Questão {questao.codigo} · {questao.materia}
              {questao.prova && (
                <span className="mt-1 block normal-case tracking-normal text-muted">
                  {questao.prova}, nº {questao.numero}
                </span>
              )}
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

          <label className="mb-5 flex flex-wrap items-center gap-2 text-sm text-muted">
            Matéria
            <select
              value={materias?.find((materia) => materia.nome === questao.materia)?.id ?? ''}
              disabled={!materias || definirMateria.isPending}
              onChange={(evento) => definirMateria.mutate({ questaoId: questao.id, materiaId: Number(evento.target.value) })}
              className="rounded-lg border border-border bg-bg p-2 text-sm text-text-base"
            >
              {materias?.map((materia) => (
                <option key={materia.id} value={materia.id}>{materia.nome}</option>
              ))}
            </select>
            {definirMateria.isPending && <span>Salvando…</span>}
            {definirMateria.isSuccess && definirMateria.variables.questaoId === questao.id && (
              <span role="status" className="text-green">Matéria alterada.</span>
            )}
            {definirMateria.error && <span role="alert" className="text-red-400">{definirMateria.error.message}</span>}
          </label>

          {editandoId === questao.id ? (
            <EditorTexto
              key={questao.id}
              questaoId={questao.id}
              enunciado={questao.enunciado}
              alternativas={questao.alternativas}
              onRascunho={(pendente) => onRascunho('texto', pendente)}
              onFechar={() => setEditandoId(null)}
            />
          ) : (
            <Button type="button" variant="outline" onClick={() => setEditandoId(questao.id)} className="mb-4">
              Editar enunciado e alternativas
            </Button>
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
            <>
              <div className="mt-6 rounded-lg border border-border bg-bg/50 p-4">
                <p className="mb-2 text-xs uppercase tracking-[0.18em] text-muted">
                  {questao.anulada ? 'Anulada pela banca' : `Gabarito ${questao.gabarito ?? 'não informado'}`} · Como o usuário vê o comentário
                </p>
                <p className="whitespace-pre-line text-sm leading-7 text-text-base"><TextoFormatado texto={questao.justificativa || 'Sem comentário disponível.'} /></p>
              </div>
              <EditorComentario
                key={questao.id}
                questaoId={questao.id}
                atual={questao.justificativa}
                onRascunho={(pendente) => onRascunho('comentario', pendente)}
                onSalvoEAvancar={
                  questao.proxima_sem_comentario
                    ? () => onCodigo(questao.proxima_sem_comentario)
                    : null
                }
              />
            </>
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
