import { redirect } from 'next/navigation';
import { CascaPrivada } from '@/app/components/CascaPrivada';
import { SinalPresenca } from '@/app/components/SinalPresenca';
import { createClient } from '@/lib/supabase/server';

export default async function PrivateLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const [perfilResult, planoResult, criadorResult] = await Promise.all([
    supabase.from('profiles').select('nome,sobrenome,cidade,estado,uf,avatar_url').eq('id', user.id).single(),
    supabase.rpc('plano_atual_usuario'),
    supabase.rpc('eh_administrador'),
  ]);
  const profile = perfilResult.data;
  const plano = planoResult.data;

  // Sem o perfil, a tela abre sem a barra e mostra o próprio erro.
  if (!profile) {
    return (
      <>
        <SinalPresenca />
        {children}
      </>
    );
  }

  // O cadastro grava o caminho no bucket; o perfil grava a URL completa.
  const foto = profile.avatar_url;
  const fotoUrl = !foto || foto.startsWith('http') ? foto : supabase.storage.from('avatars').getPublicUrl(foto).data.publicUrl;

  return (
    <>
      <SinalPresenca />
      <CascaPrivada
        perfil={{
          nome: profile.nome,
          sobrenome: profile.sobrenome,
          fotoUrl,
          plano: plano === 'max' ? 'Max' : plano === 'premium' ? 'Premium' : 'Gratuito',
          local: [profile.cidade, profile.uf ?? profile.estado].filter(Boolean).join(', ') || null,
        }}
        criador={Boolean(criadorResult.data)}
        gratuito={plano === 'gratuito'}
      >
        {children}
      </CascaPrivada>
    </>
  );
}
