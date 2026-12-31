import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { cotaSemanalSchema } from '@/schema/cota';
import { estatisticasSchema } from '@/schema/estatisticas';
import { provasCompletasSchema, type ProvaCompleta } from '@/schema/prova-completa';
import { PainelInicial } from './PainelInicial';
import { nomeConcurso } from '@/schema/perfil';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const [perfilResult, estatisticasResult, sessaoEmAndamentoResult, cotaResult] = await Promise.all([
    supabase
      .from('profiles')
      .select('nome,concurso_alvo,uf,estado')
      .eq('id', user.id)
      .single(),
    supabase.rpc('obter_estatisticas'),
    supabase.rpc('obter_sessao_em_andamento'),
    supabase.rpc('obter_cota_semanal'),
  ]);

  if (perfilResult.error || estatisticasResult.error || sessaoEmAndamentoResult.error || cotaResult.error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-8">
        <div className="max-w-lg rounded-2xl border border-red-500/30 bg-surface p-6">
          <h1 className="font-bebas text-4xl text-text-base">Não foi possível carregar o painel</h1>
          <p role="alert" className="mt-2 text-sm text-muted">
            Atualize a página. Seus simulados e respostas continuam salvos.
          </p>
        </div>
      </main>
    );
  }

  const parsedStats = estatisticasSchema.safeParse(estatisticasResult.data);
  if (!parsedStats.success) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-8">
        <div className="max-w-lg rounded-2xl border border-red-500/30 bg-surface p-6">
          <h1 className="font-bebas text-4xl text-text-base">Painel temporariamente indisponível</h1>
          <p role="alert" className="mt-2 text-sm text-muted">Não foi possível validar os dados das estatísticas.</p>
        </div>
      </main>
    );
  }

  const parsedCota = cotaSemanalSchema.safeParse(cotaResult.data);
  const profile = perfilResult.data;

  // Prova completa é dos planos pagos; as do estado do aluno aparecem primeiro, depois as nacionais.
  let provas: ProvaCompleta[] = [];
  if (parsedCota.success && parsedCota.data.plano !== 'gratuito') {
    const lista = provasCompletasSchema.safeParse((await supabase.rpc('listar_provas_completas')).data);
    const uf = profile.uf ?? profile.estado;
    const peso = (prova: ProvaCompleta) => (prova.estado === uf ? 0 : prova.estado === 'Nacional' ? 1 : 2);
    if (lista.success) provas = [...lista.data].sort((a, b) => peso(a) - peso(b) || (b.ano ?? 0) - (a.ano ?? 0)).slice(0, 4);
  }
  return (
    <PainelInicial
      primeiroNome={profile.nome.split(' ')[0]}
      saudacao={saudacao()}
      foco={profile.concurso_alvo ? nomeConcurso(profile.concurso_alvo) : null}
      sessaoEmAndamento={sessaoEmAndamentoResult.data}
      cota={parsedCota.success ? parsedCota.data : null}
      estatisticas={parsedStats.data}
      provas={provas}
    />
  );
}

function saudacao() {
  const hora = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(new Date()));
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}
