'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { useExcluirConta } from '@/hooks/use-perfil';

const PALAVRA_CONFIRMACAO = 'EXCLUIR';

export function ExcluirContaSection({ userId }: { userId: string }) {
  const router = useRouter();
  const excluirConta = useExcluirConta(userId);
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');

  const podeExcluir =
    senha.length > 0 && confirmacao.trim().toUpperCase() === PALAVRA_CONFIRMACAO && !excluirConta.isPending;

  const cancelar = () => {
    setAberto(false);
    setSenha('');
    setConfirmacao('');
    excluirConta.reset();
  };

  const excluir = async () => {
    if (!podeExcluir) return;
    try {
      await excluirConta.mutateAsync(senha);
      router.push('/');
      router.refresh();
    } catch {
      // A mensagem de erro é exibida abaixo, a partir do estado da mutação.
    }
  };

  return (
    <section className="flex flex-col justify-center rounded-2xl border border-red-500/30 bg-surface p-5">
      <p className="text-[11px] uppercase tracking-[0.18em] text-muted">Excluir conta</p>

      {!aberto ? (
        <>
          <p className="mt-3 text-sm leading-6 text-muted">
            Apaga sua conta e todos os seus dados: perfil, foto, simulados, respostas e estatísticas. Essa ação não
            pode ser desfeita.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setAberto(true)}
            className="mt-4 border-red-500/40 text-red-500 hover:border-red-500 hover:bg-red-500/10"
          >
            Excluir minha conta
          </Button>
        </>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-sm leading-6 text-muted">
            Para confirmar, informe sua senha e digite <strong className="text-text-base">{PALAVRA_CONFIRMACAO}</strong>.
            Seus dados serão apagados na hora. Registros de acesso exigidos por lei podem ser mantidos pelo prazo legal.
          </p>
          <Input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="Sua senha"
            autoComplete="current-password"
            className="h-11"
          />
          <Input
            value={confirmacao}
            onChange={(e) => setConfirmacao(e.target.value)}
            placeholder={`Digite ${PALAVRA_CONFIRMACAO}`}
            autoComplete="off"
            className="h-11"
          />
          {excluirConta.isError && (
            <p role="alert" className="text-sm text-red-500">
              {excluirConta.error.message}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={excluir}
              disabled={!podeExcluir}
              className="bg-red-600 text-white hover:bg-red-500"
            >
              {excluirConta.isPending ? 'Excluindo…' : 'Excluir definitivamente'}
            </Button>
            <Button type="button" variant="outline" onClick={cancelar} disabled={excluirConta.isPending}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
