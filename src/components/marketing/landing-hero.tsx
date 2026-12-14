"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import { AtalhoDemo } from "./atalho-demo";
import { PAINEIS, type Panel } from "./landing-copy";
import { PainelPalco } from "./painel-palco";

// ssr:false só é permitido em Client Component (por isso este wrapper existe).
// Ver node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md.
const LandingStage = dynamic(() => import("./landing-3d-stage"), { ssr: false });

/**
 * O primeiro painel do palco 3D desenhado no HTML, enquanto o palco de verdade
 * (three + modelo) não monta. Resolve duas coisas medidas no Lighthouse:
 * reserva os 400vh do palco (sem isso as seções de baixo pulavam quatro telas,
 * CLS 1,0) e põe título e botão na tela de imediato, em vez de escondê-los
 * atrás de uma tela de carregamento até a cena baixar (LCP 2,8s).
 */
function ReservaDoPalco({ cta }: { cta: ReactNode }) {
  return (
    <section className="rg-stage">
      <div aria-hidden className="rg-canvas" />
      <PainelPalco p={PAINEIS[0]} indice={0} headline={PAINEIS[0].headline} cta={cta} visivel />
    </section>
  );
}

const MOBILE_QUERY = "(max-width: 767px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function PainelResumo({
  p,
  align = "left",
  destaque = false,
}: {
  p: Panel;
  align?: "left" | "center";
  /** Tipografia maior, só o primeiro painel, que é o hero da página. */
  destaque?: boolean;
}) {
  const centralizado = align === "center";
  return (
    <div>
      <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-primary uppercase">{p.eyebrow}</p>
      <h2
        className={cn(
          "mb-3 font-bold tracking-tight whitespace-pre-line",
          destaque ? "text-[2.5rem] leading-[1.05] sm:text-5xl" : "text-3xl sm:text-4xl",
        )}
      >
        {p.headline}
      </h2>
      {p.lede && (
        <p
          className={cn(
            "leading-relaxed text-muted-foreground",
            destaque ? "text-base sm:text-lg" : "text-[15px]",
            "max-w-[46ch]",
            centralizado && "mx-auto",
          )}
        >
          {p.lede}
        </p>
      )}
      {p.stats && (
        <div className={cn("mt-4 flex gap-12", centralizado && "justify-center")}>
          {p.stats.map((s) => (
            <div key={s.label} className={cn("flex flex-col", centralizado && "items-center")}>
              <span className="text-4xl font-bold tracking-tight text-primary">{s.num}</span>
              <span className="text-xs tracking-[0.06em] text-muted-foreground uppercase">{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Pedaços do app que ilustram cada cartão do mobile, na ordem dos painéis 2 a 4.
// São desenho, não componente real: mudou a tela no app, ajuste aqui à mão.
const FRAGMENTOS = [
  <div key="hoje" className="flex items-center justify-between">
    <div>
      <p className="text-[10px] font-bold tracking-wide text-muted-foreground">TREINO DE HOJE</p>
      <p className="mt-1 text-lg font-extrabold">Perna</p>
    </div>
    <div className="flex gap-1.5">
      {[true, true, false, false].map((feita, j) => (
        <span key={j} className={cn("h-2.5 w-2.5 rounded-full", feita ? "bg-primary" : "bg-foreground/15")} />
      ))}
    </div>
  </div>,
  <div key="registro" className="grid grid-cols-2 gap-2">
    {[
      ["85", "carga (kg)"],
      ["6", "reps"],
    ].map(([valor, rotulo]) => (
      <div key={rotulo} className="rounded-xl bg-secondary py-3 text-center">
        <p className="text-2xl font-extrabold tabular-nums">{valor}</p>
        <p className="text-[10px] font-bold tracking-wide text-muted-foreground uppercase">{rotulo}</p>
      </div>
    ))}
  </div>,
  <div key="frequencia" className="grid grid-cols-12 gap-1">
    {[1, 2, 2, 1, 2, 2, 0, 2, 2, 2, 1, 2].map((nivel, j) => (
      <span
        key={j}
        className={cn(
          "aspect-square rounded-[5px]",
          nivel === 2 ? "bg-primary" : nivel === 1 ? "bg-foreground/30" : "bg-secondary",
        )}
      />
    ))}
  </div>,
];

function MobileHero({ animar, cta }: { animar: boolean; cta: ReactNode }) {
  const [heroPainel, ...painesRestantes] = PAINEIS;
  return (
    <>
      {/* Produto na primeira tela: título, botão e o atalho funcionando. Antes
          era só texto em tela cheia, sem ação e sem mostrar o app. */}
      <section id="lp-topo">
        {/* Precisa limpar o header fixo (~80px + safe-area inset): com o py-16
            padrão o eyebrow subia por baixo dos botões no iPhone. */}
        <div
          className="mx-auto w-full max-w-xl px-6 pb-16 text-center"
          style={{ paddingTop: "calc(env(safe-area-inset-top) + 6.5rem)" }}
        >
          <PainelResumo p={heroPainel} align="center" destaque />
          {cta}
          <div className="mt-12">
            <AtalhoDemo animar={animar} />
          </div>
        </div>
      </section>

      {/* Um cartão por mensagem, com um pedaço do produto em cima. O texto
          fica à esquerda DENTRO do cartão: solto na tela ele ficava sem borda
          de referência, e animado pela rolagem atrapalhava a leitura. */}
      <section className="border-t border-border">
        <div className="mx-auto flex max-w-xl flex-col gap-3 px-4 py-12">
          {painesRestantes.map((p, i) => (
            <div key={i} className="rounded-3xl bg-card p-5">
              <div aria-hidden className="mb-5 rounded-2xl bg-background p-4">
                {FRAGMENTOS[i]}
              </div>
              <PainelResumo p={p} />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function DesktopEstatico({ cta }: { cta: ReactNode }) {
  return (
    <section
      className="mx-auto grid max-w-6xl gap-16 px-6 py-16"
      style={{ paddingTop: "calc(env(safe-area-inset-top) + 7rem)" }}
    >
      <div className="grid gap-12">
        {PAINEIS.map((p, i) => (
          <div key={i}>
            <PainelResumo p={p} />
            {i === 0 && <div className="mt-8">{cta}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Hero da LP: mobile-first no HTML.
 *
 * O Lighthouse mobile media LCP no H2 "Cada treino, um degrau.". Se esse texto
 * só existir depois do matchMedia no cliente, o element render delay estoura
 * (~1,6s no report). Por isso o markup mobile vai no SSR; no desktop (>=md)
 * o primeiro painel do palco também vai no HTML (`ReservaDoPalco`), e o palco
 * 3D assume o lugar dele quando termina de baixar.
 */
export default function LandingHero({ ctaMobile, ctaDesktop }: { ctaMobile: ReactNode; ctaDesktop: ReactNode }) {
  const [ehMobile, setEhMobile] = useState<boolean | null>(null);
  const [reduzido, setReduzido] = useState(false);
  const [palcoMontado, setPalcoMontado] = useState(false);

  useEffect(() => {
    const mqReduzido = window.matchMedia(REDUCED_MOTION_QUERY);
    const mqMobile = window.matchMedia(MOBILE_QUERY);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReduzido(mqReduzido.matches);
    setEhMobile(mqMobile.matches);
    const onChangeReduzido = (e: MediaQueryListEvent) => setReduzido(e.matches);
    const onChangeMobile = (e: MediaQueryListEvent) => setEhMobile(e.matches);
    mqReduzido.addEventListener("change", onChangeReduzido);
    mqMobile.addEventListener("change", onChangeMobile);
    return () => {
      mqReduzido.removeEventListener("change", onChangeReduzido);
      mqMobile.removeEventListener("change", onChangeMobile);
    };
  }, []);

  const marcarPalcoMontado = useCallback(() => setPalcoMontado(true), []);

  // Desktop confirmado: palco 3D ou fallback estático (reduced-motion).
  if (ehMobile === false) {
    if (reduzido) return <DesktopEstatico cta={ctaDesktop} />;
    return (
      <>
        {!palcoMontado && <ReservaDoPalco cta={ctaDesktop} />}
        <LandingStage cta={ctaDesktop} onMontado={marcarPalcoMontado} />
      </>
    );
  }

  // Mobile, ou ainda pendente (SSR + hidratação): H2 no HTML para o LCP.
  // Em viewports md+ o hero mobile fica oculto e a reserva mostra o primeiro
  // painel até o efeito acima promover para LandingStage.
  return (
    <>
      <div className="md:hidden">
        <MobileHero animar={ehMobile === true && !reduzido} cta={ctaMobile} />
      </div>
      {ehMobile === null && (
        <div className="hidden md:block">
          <ReservaDoPalco cta={ctaDesktop} />
        </div>
      )}
    </>
  );
}
