import Link from 'next/link';

export default function PrivacidadePage() {
  return (
    <main className="min-h-screen bg-bg px-4 py-10 md:px-8">
      <article className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-6 md:p-10">
        <Link href="/" className="text-sm font-medium text-accent underline">Voltar ao início</Link>
        <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.18em] text-accent">Privacidade</p>
        <h1 className="mt-2 font-bebas text-5xl tracking-wide text-text-base">Seus dados na Estudee</h1>
        <p className="mt-3 text-sm text-muted">Versão preliminar · 11 de dezembro de 2026</p>

        <aside role="note" className="mt-6 rounded-xl border border-accent/30 bg-accent/10 p-4 text-sm leading-6 text-text-base">
          Esta versão descreve o funcionamento atual do MVP e ainda precisa da identificação do controlador, do canal de privacidade, dos prazos de retenção e da revisão jurídica antes do lançamento público.
        </aside>

        <div className="mt-8 space-y-7 text-sm leading-7 text-muted">
          <section>
            <h2 className="text-lg font-semibold text-text-base">1. Dados tratados</h2>
            <p>A conta pode incluir nome, e-mail, cidade, estado, telefone, concurso-alvo e foto de perfil. O usuário também pode informar UF e município (pelo código IBGE) no perfil. A plataforma registra respostas, resultados e tempo ativo dos simulados. Enquanto você usa o site conectado, registramos também a data e a hora do seu último acesso (só a mais recente), para saber quantas pessoas estão online. Se você reportar um erro em uma questão, guardamos o relato ligado à sua conta; ao excluir a conta, o relato continua, sem a sua identificação.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-text-base">2. Finalidades</h2>
            <p>Os dados de conta são usados para autenticação e funcionamento do perfil. Respostas e sessões são usadas para mostrar resultados e estatísticas. A localização informada no perfil é usada apenas para identificar a conta e não é exibida a outros usuários.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-text-base">3. Compartilhamento e fornecedores</h2>
            <p>O serviço utiliza Supabase para autenticação e armazenamento de dados e Vercel para hospedagem da aplicação. O pagamento Premium é combinado por Pix manual, fora do aplicativo; a equipe confere o pagamento e ativa o acesso no banco de dados. O aplicativo não coleta dados bancários nem envia dados a um processador de pagamentos.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-text-base">4. Segurança e retenção</h2>
            <p>O acesso às sessões e às respostas é limitado ao respectivo usuário. Você pode excluir sua conta a qualquer momento em Perfil, na seção Excluir conta; perfil, foto, simulados e respostas são apagados na hora.</p>
            <p className="mt-2">Para cumprir o Marco Civil da Internet (Lei 12.965/2014, art. 15), registramos a data e a hora do cadastro, dos logins e da exclusão da conta, junto com o endereço IP e o navegador usados. Esses registros ficam guardados por 6 meses, são acessíveis apenas à administração do serviço e podem permanecer por esse prazo mesmo após a exclusão da conta; depois disso são apagados automaticamente. Só são fornecidos a terceiros por ordem judicial.</p>
            <p className="mt-2">Simulados abertos sem atividade por mais de 48 horas são concluídos automaticamente com as respostas já dadas (ou descartados, se não houver nenhuma).</p>
          </section>
          <section id="cookies">
            <h2 className="text-lg font-semibold text-text-base">5. Cookies</h2>
            <p>Usamos apenas cookies essenciais ao funcionamento do site. Eles não são usados para publicidade nem para acompanhar sua navegação em outros sites:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li><strong className="text-text-base">Sessão de login</strong> (Supabase, nome iniciado por <code>sb-</code>): mantém você conectado; dura enquanto a sessão estiver ativa.</li>
              <li><strong className="text-text-base">estudee-tema</strong>: lembra se você prefere o tema claro ou escuro; dura 1 ano e só é criado quando você escolhe um tema.</li>
              <li><strong className="text-text-base">estudee-cookies</strong>: lembra que você viu o aviso de cookies; dura 1 ano.</li>
            </ul>
            <p className="mt-2">Se passarmos a usar cookies de análise ou publicidade, pediremos seu consentimento antes, com a opção de recusar.</p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-text-base">6. Solicitações de privacidade</h2>
            <p>O nome e o canal de contato do controlador precisam ser informados nesta seção para que o usuário possa exercer seus direitos relacionados a dados pessoais.</p>
          </section>
        </div>
      </article>
    </main>
  );
}
