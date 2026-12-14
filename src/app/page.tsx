import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Calendar,
  Check,
  Hand,
  Lock,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import { AtalhoDemoDesktop } from "@/components/marketing/atalho-demo";
import { BarraCtaMobile } from "@/components/marketing/barra-cta-mobile";
import LandingHero from "@/components/marketing/landing-hero";
import { LandingTestimonialsLazy } from "@/components/marketing/landing-testimonials-lazy";
import { SairButton } from "@/components/auth/sair-button";
import { createClient } from "@/lib/supabase/server";
import { PLANO } from "@/lib/pricing";
import { LegalFooterLinks } from "@/components/legal/legal-footer-links";

// Reflete o seed automático (migração 0015): a conta nasce com Peito/Perna
// montados, então "montar treino" deixou de ser um passo do usuário. Chegar
// na primeira série caiu de 3 passos pra 2; o 3º card vira o benefício
// seguinte (evolução), não mais um passo até a primeira série.
const PASSOS = [
  {
    numero: "1",
    titulo: "Entre com o Google",
    descricao:
      "A conta já nasce com Peito e Perna montados: nada pra configurar antes de treinar.",
  },
  {
    numero: "2",
    titulo: "Registre a série",
    descricao:
      "Carga, reps e qualidade em três toques, entre uma série e outra.",
  },
  {
    numero: "3",
    titulo: "Veja a evolução",
    descricao: "Gráfico de carga por exercício e volume semanal, sem esforço.",
  },
];

const BENEFICIOS = [
  {
    icon: TrendingUp,
    titulo: "Progressão real",
    descricao:
      "Todo exercício com seu próprio histórico de carga, sem se perder em planilhas.",
  },
  {
    icon: Hand,
    titulo: "Toques grandes",
    descricao:
      "Interface pensada pra registrar suado, entre séries, sem precisão de laboratório.",
  },
  {
    icon: Calendar,
    titulo: "Seu treino, sua ordem",
    descricao:
      "Monte a divisão que quiser, sem forçar PPL, Upper/Lower ou qualquer modelo.",
  },
  {
    icon: Target,
    titulo: "Qualidade da série",
    descricao:
      "Marque se a série foi boa, razoável ou ruim: contexto que a carga sozinha não dá.",
  },
  // Mesmo ícone que o botão do atalho no AppHeader, LP e app falando a mesma
  // língua. O "no iPhone" no título é deliberado: Atalhos não existe no Android
  // e prometer isso a todo visitante seria falso.
  {
    icon: Zap,
    titulo: "Atalho no iPhone",
    descricao:
      "Registre a série sem abrir o app: um atalho na tela de início resolve entre uma série e outra.",
  },
  {
    icon: Lock,
    titulo: "Seus dados",
    descricao:
      "Seu histórico fica com você, sem redes sociais, sem feed, sem distração.",
  },
];

const LINK_HEADER =
  "flex h-10 items-center rounded-full border border-border px-4 text-[13px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary";

/**
 * CTA de assinatura da LP.
 *
 * Logado, envia direto pro checkout do Stripe, a mesma rota que o formulário do
 * `/assinar` usa. Antes apontava pro `/assinar`, onde o usuário tinha que clicar
 * em "Assinar" de novo: a mesma palavra duas vezes para uma ação, com o preço já
 * visível aqui na LP.
 *
 * Anônimo continua indo pro cadastro, porque o checkout exige sessão.
 */
function CtaAssinar({
  logado,
  className,
  children,
}: {
  logado: boolean;
  className: string;
  children: React.ReactNode;
}) {
  if (!logado) {
    return (
      <Link href="/login" className={className}>
        {children}
      </Link>
    );
  }
  return (
    <form action="/api/stripe/checkout" method="POST" className="contents">
      <button type="submit" className={className}>
        {children}
      </button>
    </form>
  );
}

/**
 * A LP é dinâmica (não mais estática) porque precisa saber se há sessão: o
 * middleware libera esta página pra quem está logado sem assinatura, é a saída
 * do paywall que não custa a sessão, e pra esse visitante "Entrar" e "Criar
 * conta" são convites errados. Ele já entrou e já criou.
 */
export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  // Rede de segurança para `code` que aterrissa na raiz em vez do
  // /auth/callback. Acontece quando o Supabase descarta o `redirectTo` (valor
  // fora da allowlist de Redirect URLs) e cai no fallback, que é a RAIZ do Site
  // URL, e também nos templates de e-mail, que usam o Site URL como base.
  // Sem isto o código se perde em silêncio: a página carrega normalmente e
  // nenhuma sessão é criada.
  const { code } = await searchParams;
  if (code) {
    redirect(`/auth/callback?code=${encodeURIComponent(code)}`);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const logado = user !== null;

  return (
    <div className="bg-background text-foreground">
      {/* `viewportFit: "cover"` no root layout faz a página ocupar a área da
          Dynamic Island / status bar, então o topo precisa do inset, sem ele os
          botões encostam no relógio no iPhone. Mesmo padrão do bottom-nav. */}
      <header
        className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 pb-5 sm:px-8"
        style={{ paddingTop: "calc(env(safe-area-inset-top) + 1.25rem)" }}
      >
        <span className="text-lg font-bold tracking-tight">TapGym</span>
        <div className="flex items-center gap-2">
          {logado ? (
            <>
              <CtaAssinar logado={logado} className={LINK_HEADER}>
                Assinar
              </CtaAssinar>
              {/* Sair tem que existir aqui: sem assinatura o usuário só alcança
                  esta página e o /assinar, então este e o do paywall são os
                  únicos pontos de saída do app. */}
              <SairButton
                redirectTo="/"
                className="h-10 rounded-full px-4 text-[13px] font-semibold"
              />
            </>
          ) : (
            <>
              <Link href="/login" className={LINK_HEADER}>
                Entrar
              </Link>
              <Link
                href="/login"
                className="hidden h-10 items-center rounded-full bg-primary px-4 text-[13px] font-bold text-primary-foreground md:flex"
              >
                Começar grátis
              </Link>
            </>
          )}
        </div>
      </header>

      <main>
      <h1 className="sr-only">TapGym: progressão de carga, sem planilha.</h1>

      {/* Experiência 3D (ou fallback estático em reduced-motion) */}
      <LandingHero
        ctaDesktop={
          <div className="flex items-center gap-4">
            <CtaAssinar
              logado={logado}
              className="flex h-12 items-center justify-center rounded-xl bg-primary px-7 text-[15px] font-bold text-primary-foreground transition-transform hover:scale-[1.02]"
            >
              {logado ? "Assinar" : "Começar grátis"}
            </CtaAssinar>
            <span className="text-[13px] text-muted-foreground">
              {logado ? `${PLANO.preco} ${PLANO.periodo}` : PLANO.trial}
            </span>
          </div>
        }
        ctaMobile={
          <>
            <CtaAssinar
              logado={logado}
              className="mx-auto mt-7 flex h-12 w-full max-w-xs items-center justify-center rounded-xl bg-primary px-6 text-[15px] font-bold text-primary-foreground"
            >
              {logado ? "Assinar" : "Começar grátis"}
            </CtaAssinar>
            <p className="mt-3 text-[13px] text-muted-foreground">
              {logado ? `${PLANO.preco} ${PLANO.periodo}` : PLANO.trial}
            </p>
          </>
        }
      />

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <p className="text-[12px] font-bold tracking-[0.14em] text-primary uppercase">
            Como funciona
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Dois passos até a primeira série.
          </h2>
          {/* Stepper: círculo mais linha de conexão, sem caixa de card, a spec
              da LP pede editorial flat, sem a superfície/sombra que o app usa.
              Vertical no mobile (ícone à esquerda, texto à direita, linha desce
              pro próximo círculo); horizontal a partir de md (linha ao lado do
              círculo, texto embaixo). */}
          <div className="mt-12 flex flex-col md:flex-row md:items-start md:gap-8">
            {PASSOS.map((passo, i) => (
              <div
                key={passo.numero}
                className="flex gap-4 md:flex-1 md:flex-col md:gap-0"
              >
                <div className="flex flex-col items-center md:w-full md:flex-row">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-[15px] font-bold text-primary-foreground">
                    {passo.numero}
                  </span>
                  {i < PASSOS.length - 1 && (
                    <span
                      aria-hidden
                      className="mt-2 h-8 w-px bg-border md:mt-0 md:ml-3 md:h-px md:w-full"
                    />
                  )}
                </div>
                <div className="pb-8 md:mt-5 md:pb-0">
                  <h3 className="text-[17px] font-bold tracking-tight">
                    {passo.titulo}
                  </h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground md:max-w-[26ch]">
                    {passo.descricao}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <p className="text-[12px] font-bold tracking-[0.14em] text-primary uppercase">
            Por que o TapGym
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Feito pra usar dentro da academia.
          </h2>
          {/* Grade de cartões: duas colunas no celular, três no desktop com o
              atalho em destaque (2x2) e a demonstração animada dentro dele. */}
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3">
            {BENEFICIOS.map((b) => {
              const destaque = b.icon === Zap;
              return (
                <div
                  key={b.titulo}
                  className={
                    destaque
                      ? "order-first col-span-2 flex items-center gap-8 rounded-3xl bg-card p-5 md:row-span-2 md:p-8"
                      : "rounded-3xl bg-card p-5 last:col-span-2 md:last:col-span-1"
                  }
                >
                  {destaque && (
                    <div className="hidden shrink-0 md:block">
                      <AtalhoDemoDesktop />
                    </div>
                  )}
                  <div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-primary">
                      <b.icon size={20} aria-hidden="true" />
                    </span>
                    <h3
                      className={
                        destaque
                          ? "mt-4 text-[15px] font-bold tracking-tight md:text-2xl"
                          : "mt-4 text-[15px] font-bold tracking-tight"
                      }
                    >
                      {b.titulo}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">
                      {b.descricao}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div
          id="preco"
          className="mx-auto max-w-6xl px-6 py-20 text-center md:grid md:grid-cols-2 md:items-center md:gap-16 md:py-28 md:text-left"
        >
          <div>
            <p className="text-[12px] font-bold tracking-[0.14em] text-primary uppercase">
              Preço
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Um plano. Sem pegadinha.
            </h2>
            <p className="mx-auto mt-3 max-w-[36ch] text-[15px] text-muted-foreground md:mx-0">
              {PLANO.trial}. Depois, {PLANO.preco} {PLANO.periodo}.
            </p>
          </div>
          <div className="mx-auto mt-12 w-full max-w-md rounded-3xl bg-card p-8 text-left md:mt-0 md:ml-auto md:mr-0">
            <p className="text-[12px] font-bold tracking-[0.14em] text-primary uppercase">
              {PLANO.nome}
            </p>
            <p className="mt-2 text-5xl font-bold tracking-tight">
              {PLANO.preco}
            </p>
            <p className="mt-1 text-[14px] text-muted-foreground">
              {PLANO.periodo}
            </p>
            <p className="mt-4 text-[14px] font-semibold text-primary">
              {PLANO.trial}
            </p>
            <ul className="mt-6 flex flex-col gap-2.5 text-[14px]">
              {PLANO.beneficios.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check
                    size={16}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
            <CtaAssinar
              logado={logado}
              className="mt-8 flex h-12 items-center justify-center rounded-xl bg-primary px-6 text-[15px] font-bold text-primary-foreground transition-transform hover:scale-[1.02]"
            >
              {logado ? "Assinar" : "Começar grátis"}
            </CtaAssinar>
          </div>
        </div>
      </section>

      <LandingTestimonialsLazy />

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-6 py-20 text-center md:py-28">
          <h2 className="mx-auto max-w-[26ch] text-3xl font-bold tracking-tight sm:text-4xl">
            Sua próxima carga máxima começa aqui.
          </h2>
          <p className="mx-auto mt-4 max-w-[40ch] text-[15px] text-muted-foreground">
            {logado
              ? "Libere o app e registre sua primeira série hoje."
              : `${PLANO.trial}. Crie sua conta e registre a primeira série hoje.`}
          </p>
          {/* "Começar grátis" / "Criar conta" só pra quem não tem: quem já criou
              vê a ação que falta de verdade, que é assinar. */}
          <CtaAssinar
            logado={logado}
            className="mx-auto mt-8 flex h-12 w-full max-w-xs items-center justify-center rounded-xl bg-primary px-6 text-[15px] font-bold text-primary-foreground transition-transform hover:scale-[1.02]"
          >
            {logado ? "Assinar" : "Começar grátis"}
          </CtaAssinar>
        </div>
      </section>
      </main>

      <BarraCtaMobile>
        <div className="min-w-0">
          <p className="text-[14px] font-bold">
            {PLANO.preco} {PLANO.periodo}
          </p>
          <p className="truncate text-[12px] text-muted-foreground">
            {PLANO.trial}
          </p>
        </div>
        <CtaAssinar
          logado={logado}
          className="flex h-11 shrink-0 items-center justify-center rounded-xl bg-primary px-5 text-[14px] font-bold text-primary-foreground"
        >
          {logado ? "Assinar" : "Começar grátis"}
        </CtaAssinar>
      </BarraCtaMobile>

      {/* pb maior no celular: a barra fixa cobriria o fim do rodapé. */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-2 px-6 pt-10 pb-28 text-center md:pb-10 text-[13px] text-muted-foreground">
          <span className="font-bold text-foreground">TapGym</span>
          <LegalFooterLinks />
          <span>© 2026 TapGym. Todos os direitos reservados.</span>
        </div>
      </footer>
    </div>
  );
}
