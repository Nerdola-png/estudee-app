import Link from 'next/link';
import { Logo } from '@/app/components/Logo';
import { ProvaCompletaDemo } from '@/app/components/ProvaCompletaDemo';
import { Reveal } from '@/app/components/Reveal';
import { ThemeToggle } from '@/app/components/ThemeToggle';
import {
  IconeCelular,
  IconeGratis,
  IconeJudiciaria,
  IconeJuridica,
  IconeExames,
  IconeOab,
  IconePix,
  IconePolicial,
  IconeVestibular,
  PassoConta,
  PassoFoco,
  PassoResponder,
  PassoResultado,
} from '@/app/components/Ilustracoes';

const CATEGORIAS = [
  { Icone: IconeJuridica, nome: 'Carreiras Jurídicas' },
  { Icone: IconeJudiciaria, nome: 'Magistratura' },
  { Icone: IconePolicial, nome: 'Carreiras Policiais' },
  { Icone: IconeOab, nome: 'OAB' },
  { Icone: IconeExames, nome: 'Exames Nacionais' },
  { Icone: IconeVestibular, nome: 'Vestibulares' },
] as const;

const PASSOS = [
  { n: 1, Ilustracao: PassoConta, title: 'Crie sua conta', desc: 'Defina seu foco e organize sua rotina de estudo' },
  { n: 2, Ilustracao: PassoFoco, title: 'Escolha o foco', desc: 'Combine bancas, matérias e tamanho do simulado' },
  { n: 3, Ilustracao: PassoResponder, title: 'Responda', desc: 'Corrija suas respostas e tenha acesso aos comentários' },
  { n: 4, Ilustracao: PassoResultado, title: 'Veja o resultado', desc: 'Acompanhe seus acertos por matéria e o tempo de estudo' },
] as const;

const RECURSOS = [
  { icon: '🎯', title: 'Filtros de estudo', desc: 'Combine bancas, matérias e vestibulares para montar um simulado alinhado ao seu foco.' },
  { icon: '✍️', title: 'Questões comentadas', desc: 'Veja a correção e, nas questões que já têm comentário, a explicação ao final do simulado ou em tempo real.' },
  { icon: '📊', title: 'Desempenho por matéria', desc: 'Acompanhe seus acertos e tempo médio a partir dos simulados finalizados.' },
  { icon: '🎓', title: 'Vestibulares', desc: 'Treine com provas de vestibulares, filtrando pela universidade que você quer.' },
] as const;

const PASSOS_PROVA = [
  { title: 'Escolha a prova', desc: 'Selecione um concurso da lista de provas completas.' },
  { title: 'Resolva contra o relógio', desc: 'São 3 minutos por questão, sem pausa. Se acabar, você é avisado e pode continuar.' },
  { title: 'Veja o resultado', desc: 'Confira acertos por matéria e quantas respostas vieram depois do tempo.' },
] as const;

const VANTAGENS = [
  { Icone: IconeCelular, title: 'Estude de onde estiver', desc: 'O site funciona no celular, no tablet e no computador. Retome o simulado de onde parou.' },
  { Icone: IconeGratis, title: 'Comece de graça', desc: 'Crie uma conta gratuita para começar a se preparar, sem cartão de crédito.' },
  { Icone: IconePix, title: 'Premium por Pix', desc: 'Para estudar mais, o Premium é contratado por Pix, com ativação feita pela equipe.' },
] as const;

const CARTAO = 'h-full rounded-xl border border-border bg-surface p-5 transition-all duration-300 hover:-translate-y-1 hover:border-accent/40';

const PLANOS = [
  {
    nome: 'Gratuito',
    titulo: 'GRÁTIS',
    itens: ['Até 40 questões por semana', 'Estatísticas de desempenho', 'Filtros por banca, matéria e vestibular'],
    destaque: false,
    selo: null,
    href: '/cadastro',
    cta: 'Criar conta grátis',
  },
  {
    nome: 'Premium',
    titulo: 'SOB CONSULTA',
    itens: ['Tudo do plano gratuito', 'Até 250 questões por semana', 'Simulados de até 100 questões'],
    destaque: true,
    selo: 'Pix manual',
    href: '/checkout/premium',
    cta: 'Consultar Premium',
  },
  {
    nome: 'Max',
    titulo: 'SOB CONSULTA',
    itens: ['Tudo do plano Premium', 'Sem limite semanal de questões', 'Simulados de até 200 questões'],
    destaque: true,
    selo: 'Pix manual',
    href: '/checkout/premium',
    cta: 'Consultar Max',
  },
] as const;
export default function EstudeeLandingPage() {
  return (
    <>
      <nav className="sticky top-0 z-50 flex items-center justify-between gap-3 border-b border-border bg-bg/90 px-4 py-3 backdrop-blur-[10px] sm:px-8 sm:py-4.5 lg:px-10">
        <Logo size="md" />
        <div className="hidden items-center gap-7 md:flex">
          {[
            { label: 'Recursos', href: '#recursos' },
            { label: 'Planos', href: '#planos' },
            { label: 'Privacidade', href: '/privacidade' },
          ].map((item) => (
            <Link key={item.label} href={item.href} className="text-sm font-medium text-muted no-underline transition-colors hover:text-text-base">
              {item.label}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 sm:ml-0 sm:gap-2.5">
          <ThemeToggle className="hidden sm:inline-flex" />
          <Link
            href="/login"
            className="cursor-pointer rounded-md border border-border bg-transparent px-4 py-2 text-sm font-semibold text-text-base transition-colors hover:border-muted"
          >
            Entrar
          </Link>
          <Link
            href="/cadastro"
            className="cursor-pointer rounded-md border-none bg-accent px-3 py-2 text-xs font-semibold text-bg transition-colors hover:bg-accent2 sm:px-5 sm:text-sm"
          >
            Criar Conta
          </Link>
        </div>
      </nav>

      <h2 className="sr-only">Estudee</h2>

      {/* Hero */}
      <div className="mx-auto grid max-w-275 grid-cols-1 items-center gap-8 px-4 py-12 sm:gap-10 sm:px-8 sm:py-16 lg:grid-cols-2 lg:gap-15 lg:px-10 lg:py-22.5">
        <div>
          <Reveal>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/12 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest text-accent sm:mb-6 sm:text-xs">
              <span className="size-1.5 rounded-full bg-accent motion-safe:animate-brilho" aria-hidden="true" />
              Simulados com questões reais
            </div>
          </Reveal>
          <Reveal atraso={1}>
            <h1 className="mb-5 font-bebas text-5xl leading-[0.95] tracking-wide text-text-base sm:text-6xl lg:text-7xl">
              ENTENDA O <span className="text-accent">PORQUÊ</span> DE CADA RESPOSTA
            </h1>
          </Reveal>
          <Reveal atraso={2}>
            <p className="mb-7 max-w-120 text-sm leading-[1.7] text-muted sm:mb-8 sm:text-base">
              Questões de provas anteriores para o seu concurso, exame ou vestibular.
            </p>
          </Reveal>
          <Reveal atraso={3}>
            <div className="mb-7 flex flex-col gap-3 sm:mb-10 sm:flex-row sm:flex-wrap sm:gap-3.5">
              <Link
                href="/cadastro"
                className="rounded-lg bg-accent px-8 py-3.5 text-center text-sm font-bold text-bg transition-all hover:-translate-y-px hover:bg-accent2"
              >
                Criar conta
              </Link>
              <Link
                href="#como-funciona"
                className="rounded-lg border border-border bg-transparent px-8 py-3.5 text-center text-sm font-semibold text-text-base transition-colors hover:border-muted"
              >
                Ver como funciona
              </Link>
            </div>
            <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted sm:text-xs sm:tracking-[0.16em]">
              Concursos Públicos · OAB · Exames Nacionais · Vestibulares
            </p>
          </Reveal>
        </div>

        <Reveal atraso={2}>
          <div className="relative overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-6 motion-safe:animate-flutuar">
            <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-accent/10 blur-3xl motion-safe:animate-brilho" />
            <div className="relative">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent">Ciclo de estudo</span>
                <span className="rounded-full border border-border px-2.5 py-1 text-[10px] text-muted">Questões Reais</span>
              </div>
              <div className="rounded-xl bg-surface2 p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">Questão selecionada</p>
                <p className="mt-2 max-w-sm font-bebas text-2xl leading-tight tracking-wide text-text-base sm:text-3xl">
                  Acompanhe suas resposta em tempo real, ou simule uma prova completa!
                </p>
                <div className="mt-5 space-y-2" aria-hidden="true">
                  <div className="h-2 w-full rounded bg-border" />
                  <div className="h-2 w-5/6 rounded bg-border" />
                  <div className="h-2 w-2/3 rounded bg-border" />
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wide sm:text-xs">
                  <span className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-accent">Sua resposta</span>
                  <span className="text-muted" aria-hidden="true">→</span>
                  <span className="rounded-lg border border-border px-3 py-2 text-muted">Correção</span>
                  <span className="text-muted" aria-hidden="true">→</span>
                  <span className="rounded-lg border border-border px-3 py-2 text-muted">Comentário</span>
                </div>
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs leading-relaxed text-muted">
                <span aria-hidden="true">🔒</span>
                Questões de provas anteriores para o seu concurso, exame ou vestibular.
              </p>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Faixa de categorias */}
      <div className="mx-auto max-w-275 px-4 pb-12 sm:px-8 sm:pb-16 lg:px-10">
        <Reveal>
          <p className="mb-6 text-center text-xs font-bold uppercase tracking-widest text-muted">Treine para a sua carreira</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-6">
            {CATEGORIAS.map(({ Icone, nome }) => (
              <div
                key={nome}
                className="group flex flex-col items-center gap-3 rounded-xl border border-border bg-surface px-3 py-5 text-center transition-all duration-300 hover:-translate-y-1 hover:border-accent/40"
              >
                <Icone className="size-10 text-accent transition-transform duration-300 group-hover:scale-110" />
                <span className="text-sm font-semibold text-text-base">{nome}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>

      <div className="mx-4 h-px bg-border sm:mx-8 lg:mx-10" />

      {/* Como funciona */}
      <div id="como-funciona" className="mx-auto max-w-275 px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
        <Reveal>
          <div className="mb-2 text-xs font-bold uppercase tracking-widest text-accent">Como funciona</div>
          <div className="mb-10 font-bebas text-4xl tracking-wide text-text-base">UM CICLO DE ESTUDO COM FEEDBACK</div>
        </Reveal>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          {PASSOS.map(({ n, Ilustracao, title, desc }, i) => (
            <Reveal key={n} atraso={Math.min(i, 3) as 0 | 1 | 2 | 3} className="h-full">
              <div className={CARTAO}>
                <Ilustracao className="mb-4 h-20 w-full" />
                <div className="mb-1 font-bebas text-3xl text-accent">{n}</div>
                <h4 className="mb-1.5 font-semibold text-text-base">{title}</h4>
                <p className="text-sm leading-relaxed text-muted">{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mx-4 h-px bg-border sm:mx-8 lg:mx-10" />

      {/* Features */}
      <div id="recursos" className="mx-auto max-w-275 px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
        <Reveal>
          <div className="mb-2 text-xs font-bold uppercase tracking-widest text-accent">Recursos</div>
          <div className="mb-2 font-bebas text-4xl tracking-wide text-text-base">QUESTÕES QUE JÁ CAÍRAM, DE VÁRIAS BANCAS</div>
          <p className="mb-10 text-sm text-muted">Um ciclo de estudo construído em torno de questões de provas anteriores, com correção imediata e comentários em um número crescente de questões.</p>
        </Reveal>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {RECURSOS.map(({ icon, title, desc }, i) => (
            <Reveal key={title} atraso={i as 0 | 1 | 2 | 3} className="h-full">
              <div className={CARTAO}>
                <div className="mb-3 text-3xl">{icon}</div>
                <h3 className="mb-2 font-semibold text-text-base">{title}</h3>
                <p className="text-sm leading-relaxed text-muted">{desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mx-4 h-px bg-border sm:mx-8 lg:mx-10" />

      {/* Prova completa */}
      <div id="prova-completa" className="mx-auto max-w-275 px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <Reveal>
              <div className="mb-2 text-xs font-bold uppercase tracking-widest text-accent">Prova completa</div>
              <div className="mb-3 font-bebas text-4xl tracking-wide text-text-base">SIMULE A PROVA INTEIRA, CONTRA O RELÓGIO</div>
              <p className="mb-6 text-sm leading-relaxed text-muted">
                Para provas selecionadas, refaça todas as questões na ordem do caderno, com cronômetro de 3 minutos por questão.
              </p>
            </Reveal>
            <ol className="mb-7 space-y-4">
              {PASSOS_PROVA.map(({ title, desc }, i) => (
                <Reveal key={title} atraso={(i + 1) as 1 | 2 | 3}>
                  <li className="flex items-start gap-4">
                    <span className="font-bebas text-3xl leading-none text-accent">{i + 1}</span>
                    <span>
                      <span className="block font-semibold text-text-base">{title}</span>
                      <span className="text-sm leading-relaxed text-muted">{desc}</span>
                    </span>
                  </li>
                </Reveal>
              ))}
            </ol>
            <Reveal atraso={4}>
              <Link
                href="/checkout/premium"
                className="inline-flex rounded-lg border border-accent/60 px-6 py-3 text-sm font-bold text-accent no-underline transition-colors hover:bg-accent/10"
              >
                Conhecer o Premium
              </Link>
              <p className="mt-3 text-xs text-muted">Exclusivo dos planos Premium e Max. Não consome a sua cota semanal.</p>
            </Reveal>
          </div>
          <Reveal atraso={2}>
            <ProvaCompletaDemo />
          </Reveal>
        </div>
      </div>

      <div className="mx-4 h-px bg-border sm:mx-8 lg:mx-10" />

      {/* Vantagens */}
      <div className="mx-auto max-w-275 px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          {VANTAGENS.map(({ Icone, title, desc }, i) => (
            <Reveal key={title} atraso={i as 0 | 1 | 2}>
              <div className="flex items-center gap-3">
                <Icone className="size-10 shrink-0 text-accent" />
                <h3 className="text-lg font-semibold leading-snug text-text-base">{title}</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">{desc}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mx-4 h-px bg-border sm:mx-8 lg:mx-10" />

      {/* Planos */}
      <div className="mx-auto max-w-275 px-4 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div id="planos" className="mx-auto max-w-5xl">
          <Reveal>
            <div className="mb-10 text-center">
              <div className="mb-2 text-xs font-bold uppercase tracking-widest text-accent">Planos</div>
              <div className="mb-3 font-bebas text-4xl tracking-wide text-text-base sm:text-5xl">ESCOLHA SEU RITMO</div>
              <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted">
                Comece de graça. Os planos pagos são contratados por Pix manual, com confirmação e ativação feitas pela equipe.
              </p>
            </div>
          </Reveal>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-6">
            {PLANOS.map(({ nome, titulo, itens, destaque, selo, href, cta }, i) => (
              <Reveal key={nome} atraso={i as 0 | 1 | 2} className="h-full">
                <div
                  className={`relative flex h-full flex-col rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 sm:p-8 ${
                    destaque ? 'border-accent/50 bg-accent/5 hover:border-accent' : 'border-border bg-surface hover:border-muted'
                  }`}
                >
                  {selo && <div className="absolute -top-3 left-6 rounded-full bg-accent px-3 py-0.5 text-[11px] font-bold text-bg sm:left-8">{selo}</div>}
                  <div className={`mb-1 text-[11px] font-bold uppercase tracking-[0.18em] ${destaque ? 'text-accent' : 'text-muted'}`}>{nome}</div>
                  <div className="mb-6 font-bebas text-4xl tracking-wide text-text-base sm:text-5xl">{titulo}</div>
                  <ul className="mb-8 flex flex-1 flex-col gap-3">
                    {itens.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                        <span className="mt-0.5 font-bold text-accent">✓</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={href}
                    className={`inline-flex w-full items-center justify-center rounded-lg px-4 py-3 text-sm font-bold no-underline transition-colors ${
                      destaque ? 'border border-accent/60 text-accent hover:bg-accent/10' : 'bg-accent text-bg hover:bg-accent2'
                    }`}
                  >
                    {cta}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-muted">A cota semanal renova toda segunda-feira. Responder de novo uma questão também conta na cota.</p>
        </div>
      </div>

      <div className="mx-4 h-px bg-border sm:mx-8 lg:mx-10" />

      {/* Footer */}
      <footer id="legal" className="mx-auto max-w-275 px-4 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="mb-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto] lg:gap-16">
          <div>
            <Logo size="md" className="mb-3 block" />
            <p className="mb-4 max-w-xs text-sm leading-relaxed text-muted">
              Questões comentadas de provas anteriores para concursos públicos e vestibulares.
            </p>
            <ThemeToggle />
          </div>
          <div className="flex flex-col gap-2">
            <h5 className="mb-1 text-xs font-bold uppercase tracking-widest text-muted">Plataforma</h5>
            <Link href="#recursos" className="text-sm text-muted no-underline transition-colors hover:text-text-base">Recursos</Link>
            <Link href="#planos" className="text-sm text-muted no-underline transition-colors hover:text-text-base">Planos</Link>
            <Link href="/cadastro" className="text-sm text-muted no-underline transition-colors hover:text-text-base">Criar conta</Link>
          </div>
          <div className="flex flex-col gap-2">
            <h5 className="mb-1 text-xs font-bold uppercase tracking-widest text-muted">Legal e Suporte</h5>
            <Link href="/termos" className="text-sm text-muted no-underline transition-colors hover:text-text-base">Termos de uso</Link>
            <Link href="/privacidade" className="text-sm text-muted no-underline transition-colors hover:text-text-base">Política de privacidade</Link>
            <Link href="/privacidade#cookies" className="text-sm text-muted no-underline transition-colors hover:text-text-base">Cookies</Link>
          </div>
        </div>
        <div className="flex flex-col items-start justify-between gap-5 border-t border-border pt-6 sm:pt-8 lg:flex-row lg:gap-8">
          <p className="max-w-2xl text-xs leading-relaxed text-muted">
            <strong className="text-text-base">Aviso:</strong> A disponibilidade de questões de provas públicas depende dos direitos aplicáveis. Consulte os{' '}
            <Link href="/termos" className="text-accent underline">termos</Link> e a{' '}
            <Link href="/privacidade" className="text-accent underline">política de privacidade</Link>.
          </p>
          <div className="shrink-0 text-left text-xs text-muted lg:text-right">
            <p>© 2026 Estudee</p>
            <p>Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
