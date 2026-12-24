import { redirect } from 'next/navigation';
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

  return (
    <>
      <SinalPresenca />
      {children}
    </>
  );
}
