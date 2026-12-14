"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { initScene, type SceneHandle } from "./three/scene";
import { PAINEIS } from "./landing-copy";
import { CicloPalavra } from "./ciclo-palavra";
import { PainelPalco } from "./painel-palco";

gsap.registerPlugin(ScrollTrigger);

export default function LandingStage({ cta, onMontado }: { cta?: ReactNode; onMontado?: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [carregado, setCarregado] = useState(false);

  // Avisa o hero antes da pintura: ele tira a reserva estática no mesmo quadro
  // em que este palco entra, sem as duas alturas somarem nem o texto piscar.
  useLayoutEffect(() => {
    onMontado?.();
  }, [onMontado]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    let handle: SceneHandle | null = null;
    let cancelado = false;
    const ctx = gsap.context(() => {}, stage);

    (async () => {
      try {
        const scene = await initScene(canvas);
        if (cancelado) {
          scene.dispose();
          return;
        }
        handle = scene;
        setCarregado(true);

        const { camera, model } = scene;
        // Painel 0 tem texto alinhado à esquerda dentro do container
        // centralizado (mx-auto max-w-6xl), o celular fica no lado oposto
        // (direita), com folga maior pra não sobrar espaço morto na borda.
        model.position.x += 0.9;

        ctx.add(() => {
          // Timeline do giro/translação do iPhone, atrelada ao scroll do palco.
          // Os alvos de x (posição) alternam de lado acompanhando o alinhamento
          // do texto de cada painel, sempre deixando o celular no lado oposto
          // ao texto com folga. O giro em y (rotação), diferente da posição,
          // NÃO alterna de sinal, segue sempre no mesmo sentido, virando cada
          // vez mais, pra passar de raspão pelas costas no painel 2 e completar
          // a volta (desvirar) até o painel 3, em vez de balançar pros dois
          // lados sem nunca sair de frente.
          const tl = gsap.timeline({
            scrollTrigger: { trigger: stage, start: "top top", end: "bottom bottom", scrub: 1 },
          });
          tl.to(model.rotation, { y: -1.45, x: -0.05, duration: 1 }, 0)
            .to(model.position, { x: -1.0, duration: 1 }, 0)
            .to(model.rotation, { y: -(Math.PI + 0.15), x: -0.18, duration: 1 }, 1)
            .to(model.position, { x: 1.1, y: -0.05, duration: 1 }, 1)
            .to(camera.position, { z: 4.6, duration: 1 }, 1)
            .to(model.rotation, { y: -(2 * Math.PI + 0.6), x: 0.05, duration: 1 }, 2)
            .to(model.position, { x: -1.0, y: 0, duration: 1 }, 2)
            .to(camera.position, { z: 6.2, duration: 1 }, 2);

          // Barra de progresso do scroll.
          ScrollTrigger.create({
            trigger: stage,
            start: "top top",
            end: "bottom bottom",
            onUpdate: (self) => {
              if (progressRef.current) progressRef.current.style.width = `${self.progress * 100}%`;
              // Uma tela do app por painel: troca quando a rolagem passa da
              // metade do caminho entre dois painéis.
              scene.setTela(Math.round(self.progress * (PAINEIS.length - 1)));
            },
          });

          // Reveal de cada painel ao entrar na viewport.
          stage.querySelectorAll<HTMLElement>(".rg-panel__inner").forEach((el) => {
            gsap.to(el, {
              opacity: 1,
              y: 0,
              duration: 0.8,
              ease: "power3.out",
              scrollTrigger: {
                trigger: el.closest(".rg-panel"),
                start: "top 55%",
                end: "bottom 45%",
                toggleActions: "play reverse play reverse",
              },
            });
          });
        });
      } catch (error) {
        // Falha ao iniciar o WebGL ou carregar o GLB: a página segue
        // funcionando, só sem o celular (o canvas fica invisível).
        console.error("Falha ao carregar a cena 3D da landing:", error);
      }
    })();

    return () => {
      cancelado = true;
      ctx.revert();
      if (handle) handle.dispose();
    };
  }, []);

  return (
    <>
      <div className="rg-scroll-progress" aria-hidden>
        <div ref={progressRef} className="rg-scroll-progress__fill" />
      </div>

      <section ref={stageRef} className="rg-stage">
        {/* O celular entra em fade quando o modelo termina de carregar. Não há
            mais tela de carregamento em tela cheia: ela segurava o título e o
            botão atrás do download da cena (LCP de 2,8s no Lighthouse). */}
        <canvas
          ref={canvasRef}
          className={`rg-canvas transition-opacity duration-700 ${carregado ? "opacity-100" : "opacity-0"}`}
        />

        {PAINEIS.map((p, i) => (
          <PainelPalco
            key={i}
            p={p}
            indice={i}
            cta={i === 0 ? cta : undefined}
            // O primeiro já estava na tela (reserva do hero): nasce visível
            // pra não piscar quando o palco assume.
            visivel={i === 0}
            headline={
              p.cicloPalavras && p.cicloPalavras.length > 0 ? (
                <>
                  {p.headlinePrefixo}
                  <CicloPalavra palavras={p.cicloPalavras} />
                  {p.headlineSufixo}
                </>
              ) : (
                p.headline
              )
            }
          />
        ))}
      </section>
    </>
  );
}
