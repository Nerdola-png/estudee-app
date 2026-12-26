'use client';

import { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { ENTRADA } from '@/app/components/entrada';
import { zodResolver } from '@hookform/resolvers/zod';
import { DadosPessoaisSection } from './sections/DadosPessoaisSection';
import { LocalizacaoSection } from './sections/LocalizacaoSection';
import { SegurancaSection } from './sections/SegurancaSection';
import { AvatarSection } from './sections/AvatarSection';
import { PlanoSection } from './sections/PlanoSection';
import { ExcluirContaSection } from './sections/ExcluirContaSection';
import { Button } from '@/app/components/ui/button';
import { useMunicipiosIBGE, useSalvarPerfil } from '@/hooks/use-perfil';
import { perfilSchema } from '@/schema/perfil';

type PerfilInicial = {
  id: string;
  nome: string;
  sobrenome: string;
  cidade: string;
  estado: string;
  telefone: string | null;
  concurso_alvo: string | null;
  avatar_url: string | null;
  uf: string | null;
  municipio_ibge: string | null;
};

interface PerfilClientProps {
  perfil: PerfilInicial;
  email: string;
  plano: string;
}

export function PerfilClient({ perfil, email, plano }: PerfilClientProps) {
  const router = useRouter();
  const salvarPerfil = useSalvarPerfil(perfil.id);
  const [salvo, setSalvo] = useState(false);

  const methods = useForm({
    resolver: zodResolver(perfilSchema),
    defaultValues: {
      telefone: perfil.telefone ?? '',
      concurso_alvo: perfil.concurso_alvo ?? '',
      uf: perfil.uf ?? '',
      municipio_ibge: perfil.municipio_ibge ?? '',
    },
  });

  const { handleSubmit, formState } = methods;
  // Mesma consulta da seção de localização (fica em cache): dá o nome do município escolhido.
  const municipios = useMunicipiosIBGE(methods.watch('uf'));

  const onSubmit = async (data: NonNullable<typeof methods.formState.defaultValues>) => {
    setSalvo(false);

    // A barra lateral mostra `cidade` e `estado`, preenchidos no cadastro: acompanham a escolha.
    const cidade = data.municipio_ibge
      ? municipios.data?.find((item) => String(item.id) === data.municipio_ibge)?.nome
      : '';
    const local = data.uf && cidade !== undefined ? { cidade, estado: data.uf } : {};

    try {
      await salvarPerfil.mutateAsync({
        ...local,
        telefone: data.telefone || null,
        concurso_alvo: data.concurso_alvo || null,
        uf: data.uf || null,
        municipio_ibge: data.municipio_ibge || null,
      });
      setSalvo(true);
      router.refresh();
    } catch (error) {
      // Erro é tratado pelo hook
    }
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-1 flex-col gap-4 [@media(max-height:820px)]:gap-2.5">
        {/* Mensagens de feedback */}
        {(salvarPerfil.error || formState.errors.root?.message) && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-500"
          >
            {salvarPerfil.error?.message ||
              formState.errors.root?.message ||
              'Não foi possível salvar as alterações. Tente novamente.'}
          </div>
        )}

        {salvo && (
          <div
            role="status"
            className="rounded-lg border border-green/30 bg-green/10 p-4 text-sm text-green"
          >
            Perfil atualizado com sucesso!
          </div>
        )}

        <div className={`${ENTRADA} motion-safe:delay-100 grid flex-1 gap-4 md:grid-cols-2 xl:grid-cols-3 [@media(max-height:820px)]:gap-2.5`}>
          <AvatarSection
            avatarUrlInicial={perfil.avatar_url}
            userId={perfil.id}
            nomeCompleto={`${perfil.nome} ${perfil.sobrenome}`}
          />
          <DadosPessoaisSection
            telefoneInicial={perfil.telefone ?? ''}
            concursoAlvoInicial={perfil.concurso_alvo ?? ''}
          />
          <LocalizacaoSection
            ufInicial={perfil.uf ?? ''}
            municipioIbgeInicial={perfil.municipio_ibge ?? ''}
          />
        </div>

        <div className={`${ENTRADA} motion-safe:delay-200 grid flex-1 gap-4 md:grid-cols-2 xl:grid-cols-3 [@media(max-height:820px)]:gap-2.5`}>
          <PlanoSection plano={plano} />
          <SegurancaSection emailAtual={email} userId={perfil.id} />
          <ExcluirContaSection userId={perfil.id} />
        </div>

        <div className={`${ENTRADA} motion-safe:delay-300 flex flex-wrap items-center justify-end gap-4`}>
          <Button
            type="submit"
            disabled={formState.isSubmitting || salvarPerfil.isPending}
            className="h-11 [@media(max-height:820px)]:h-9 min-w-60 bg-accent font-semibold text-bg hover:bg-accent2"
          >
            {formState.isSubmitting || salvarPerfil.isPending ? 'Salvando…' : 'Salvar perfil'}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}