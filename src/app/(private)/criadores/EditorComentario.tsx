'use client';

import { useState } from 'react';
import { Button } from '@/app/components/ui/button';
import { useSalvarComentario } from '@/hooks/use-criadores';

// O componente é recriado a cada questão (key), então o rascunho nunca passa de uma para outra.
export function EditorComentario({
  questaoId,
  atual,
  onRascunho,
  onSalvoEAvancar,
}: {
  questaoId: string;
  atual: string | null;
  onRascunho: (pendente: boolean) => void;
  onSalvoEAvancar: (() => void) | null;
}) {
  const [texto, setTexto] = useState(atual ?? '');
  const salvar = useSalvarComentario();
  const alterado = texto.trim() !== (atual ?? '').trim();

  const gravar = async (avancar: boolean) => {
    try {
      await salvar.mutateAsync({ questaoId, comentario: texto });
    } catch {
      return;
    }
    onRascunho(false);
    if (avancar) onSalvoEAvancar?.();
  };

  return (
    <div className="mt-6 rounded-lg border border-border bg-bg/50 p-4">
      <label className="block text-xs uppercase tracking-[0.18em] text-muted">
        {atual ? 'Editar comentário' : 'Escrever comentário'}
        <textarea
          value={texto}
          maxLength={8000}
          rows={7}
          onChange={(evento) => {
            setTexto(evento.target.value);
            onRascunho(evento.target.value.trim() !== (atual ?? '').trim());
          }}
          className="mt-2 block w-full rounded-lg border border-border bg-bg p-3 text-sm normal-case leading-7 tracking-normal text-text-base"
        />
      </label>
      {salvar.error && <p role="alert" className="mt-2 text-sm text-red-400">{salvar.error.message}</p>}
      {salvar.isSuccess && !alterado && <p role="status" className="mt-2 text-sm text-green">Comentário salvo.</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        <Button
          type="button"
          disabled={!alterado || !texto.trim() || salvar.isPending}
          onClick={() => void gravar(false)}
          className="bg-accent text-bg hover:bg-accent2"
        >
          {salvar.isPending ? 'Salvando…' : 'Salvar comentário'}
        </Button>
        {onSalvoEAvancar && (
          <Button
            type="button"
            variant="outline"
            disabled={!alterado || !texto.trim() || salvar.isPending}
            onClick={() => void gravar(true)}
          >
            Salvar e ir para a próxima sem comentário
          </Button>
        )}
      </div>
    </div>
  );
}
