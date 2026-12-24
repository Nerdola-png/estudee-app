import { createClient } from '@/lib/supabase/server';
import { estatisticasSchema } from '@/schema/estatisticas';
import { PainelEstatisticas } from './PainelEstatisticas';

export default async function EstatisticasPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('obter_estatisticas');
  const parsed = error ? null : estatisticasSchema.safeParse(data);

  if (error || !parsed?.success) {
    return (
      <main className="min-h-screen bg-bg px-4 py-8 md:px-8 lg:px-10">
        <div className="mx-auto max-w-5xl rounded-2xl border border-red-500/30 bg-surface p-6">
          <h1 className="font-bebas text-4xl text-text-base">Não foi possível carregar as estatísticas</h1>
          <p role="alert" className="mt-2 text-sm text-muted">
            Tente novamente mais tarde. Seus resultados continuam salvos.
          </p>
        </div>
      </main>
    );
  }

  return <PainelEstatisticas estatisticas={parsed.data} />;
}
