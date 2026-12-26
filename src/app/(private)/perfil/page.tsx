import { redirect } from 'next/navigation';
import { ENTRADA } from '@/app/components/entrada';
import { IlustracaoPerfil } from '@/app/components/Ilustracoes';
import { createClient } from '@/lib/supabase/server';
import { PerfilClient } from './PerfilClient';

export default async function PerfilPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [perfilResult, planoResult] = await Promise.all([
    supabase
      .from('profiles')
      .select('id,nome,sobrenome,cidade,estado,telefone,concurso_alvo,avatar_url,uf,municipio_ibge')
      .eq('id', user.id)
      .single(),
    supabase.rpc('plano_atual_usuario'),
  ]);

  if (perfilResult.error || planoResult.error) {
    return (
      <main className="min-h-screen bg-bg px-4 py-8 md:px-8 lg:px-10">
        <div className="mx-auto max-w-5xl rounded-2xl border border-red-500/30 bg-surface p-6">
          <h1 className="font-bebas text-4xl text-text-base">Não foi possível carregar seu perfil</h1>
          <p role="alert" className="mt-2 text-sm text-muted">Atualize a página e tente novamente.</p>
        </div>
      </main>
    );
  }

  // O perfil pode guardar o caminho no Storage em vez da URL pública.
  const foto = perfilResult.data.avatar_url;
  const avatarUrl = foto && !foto.startsWith('http')
    ? supabase.storage.from('avatars').getPublicUrl(foto).data.publicUrl
    : foto;

  return (
    <main className="bg-bg px-4 py-8 md:px-8 lg:h-screen lg:overflow-y-auto lg:px-10 [@media(max-height:920px)]:py-5">
      <div className="mx-auto flex max-w-7xl flex-col lg:min-h-full">
        <header className={`${ENTRADA} relative mb-4 [@media(max-height:820px)]:mb-2.5 shrink-0 overflow-hidden rounded-2xl border border-border bg-surface px-6 py-4 [@media(max-height:820px)]:py-2`}>
          <div className="pointer-events-none absolute -right-10 -top-16 size-56 rounded-full bg-accent/15 blur-3xl motion-safe:animate-brilho" />
          <div className="relative flex items-center justify-between gap-6">
            <div className="min-w-0">
              <p className="text-sm text-muted">Configurar perfil</p>
              <h1 className="mt-1 font-bebas text-4xl text-text-base xl:text-5xl [@media(max-height:820px)]:text-3xl">
                Sua conta, <span className="text-accent">{perfilResult.data.nome}</span>
              </h1>
              <p className="mt-2 break-all text-sm text-muted [@media(max-height:820px)]:mt-0">{user.email}</p>
            </div>
            <IlustracaoPerfil className="hidden w-52 shrink-0 md:block [@media(max-height:920px)]:w-40 [@media(max-height:820px)]:w-28" />
          </div>
        </header>

        <PerfilClient
          perfil={{ ...perfilResult.data, avatar_url: avatarUrl }}
          email={user.email ?? ''}
          plano={planoResult.data}
        />
      </div>
    </main>
  );
}
