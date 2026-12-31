import { createClient } from '@/lib/supabase/server';
import { cadernoErrosSchema } from '@/schema/caderno';
import { PainelCaderno } from './PainelCaderno';

export default async function CadernoDeErrosPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('obter_caderno_erros');
  const parsed = error ? null : cadernoErrosSchema.safeParse(data);

  if (!parsed?.success) {
    return (
      <main className="min-h-screen bg-bg px-4 py-8 md:px-8 lg:px-10">
        <div className="mx-auto max-w-4xl rounded-2xl border border-red-500/30 bg-surface p-6">
          <h1 className="font-bebas text-4xl text-text-base">Não foi possível carregar o caderno de erros</h1>
          <p role="alert" className="mt-2 text-sm text-muted">Tente novamente mais tarde. Suas respostas continuam salvas.</p>
        </div>
      </main>
    );
  }

  return <PainelCaderno caderno={parsed.data} />;
}
