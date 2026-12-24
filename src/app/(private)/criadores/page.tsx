import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import CriadoresClient from './CriadoresClient';

export default async function CriadoresPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Quem não é criador recebe 404. A proteção dos dados está nas RPCs do banco.
  const { data: ehAdministrador } = await supabase.rpc('eh_administrador');
  if (!ehAdministrador) notFound();

  return <CriadoresClient />;
}
