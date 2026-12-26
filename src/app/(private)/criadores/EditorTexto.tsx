'use client';

import { useState } from 'react';
import { Button } from '@/app/components/ui/button';
import { useEditarTexto } from '@/hooks/use-criadores';

const CAMPO = 'mt-1 block w-full rounded-lg border border-border bg-bg p-3 text-sm normal-case leading-7 tracking-normal text-text-base';

export function EditorTexto({
  questaoId,
  enunciado,
  alternativas,
  onRascunho,
  onFechar,
}: {
  questaoId: string;
  enunciado: string;
  alternativas: { key: string; texto: string }[];
  onRascunho: (pendente: boolean) => void;
  onFechar: () => void;
}) {
  const [texto, setTexto] = useState(enunciado);
  const [opcoes, setOpcoes] = useState<Record<string, string>>(() =>
    Object.fromEntries(alternativas.map(({ key, texto: conteudo }) => [key, conteudo])),
  );
  const editar = useEditarTexto();

  const mudou = (novoTexto: string, novasOpcoes: Record<string, string>) =>
    novoTexto !== enunciado || alternativas.some(({ key, texto: conteudo }) => novasOpcoes[key] !== conteudo);
  const alterado = mudou(texto, opcoes);
  const completo = Boolean(texto.trim()) && Object.values(opcoes).every((valor) => valor.trim());

  const salvar = async () => {
    try {
      await editar.mutateAsync({ questaoId, enunciado: texto, alternativas: opcoes });
    } catch {
      return;
    }
    onRascunho(false);
    onFechar();
  };

  return (
    <div className="mb-6 space-y-3 rounded-lg border border-accent/40 bg-bg/50 p-4">
      <label className="block text-xs uppercase tracking-[0.18em] text-muted">
        Enunciado
        <textarea
          value={texto}
          rows={6}
          onChange={(evento) => {
            setTexto(evento.target.value);
            onRascunho(mudou(evento.target.value, opcoes));
          }}
          className={CAMPO}
        />
      </label>
      {alternativas.map(({ key }) => (
        <label key={key} className="block text-xs uppercase tracking-[0.18em] text-muted">
          Alternativa {key}
          <textarea
            value={opcoes[key]}
            rows={2}
            onChange={(evento) => {
              const novas = { ...opcoes, [key]: evento.target.value };
              setOpcoes(novas);
              onRascunho(mudou(texto, novas));
            }}
            className={CAMPO}
          />
        </label>
      ))}
      <p className="text-xs text-muted">Destaques da prova: **negrito** e &lt;u&gt;sublinhado&lt;/u&gt;.</p>
      {editar.error && <p role="alert" className="text-sm text-red-400">{editar.error.message}</p>}
      <div className="flex gap-3">
        <Button type="button" disabled={!alterado || !completo || editar.isPending} onClick={() => void salvar()} className="bg-accent text-bg hover:bg-accent2">
          {editar.isPending ? 'Salvando…' : 'Salvar texto'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onRascunho(false);
            onFechar();
          }}
        >
          Cancelar
        </Button>
      </div>
    </div>
  );
}
