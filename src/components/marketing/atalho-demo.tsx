"use client";

import { useEffect, useState } from "react";
import { Check, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

const PASSOS = [
  "Toque no atalho",
  "Escolha o exercício",
  "Informe a carga",
  "Informe as repetições",
  "Diga como foi",
  "Pronto, série registrada",
];

/** Tempo de cada passo na tela. O último fica mais, é o resultado. */
const DURACAO_MS = 1700;
const DURACAO_FINAL_MS = 2600;

function Pergunta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex h-full flex-col justify-end p-2.5">
      <div className="rounded-2xl bg-card p-3">
        <p className="mb-2.5 text-center text-[11px] font-bold text-muted-foreground">{titulo}</p>
        {children}
      </div>
    </div>
  );
}

function Opcao({ children, ativa = false }: { children: React.ReactNode; ativa?: boolean }) {
  return (
    <div
      className={cn(
        "mb-1.5 rounded-xl px-3 py-2.5 text-[12px] font-bold last:mb-0",
        ativa ? "bg-foreground text-background" : "bg-secondary",
      )}
    >
      {children}
    </div>
  );
}

function Tela({ passo }: { passo: number }) {
  if (passo === 0) {
    return (
      <div className="grid grid-cols-4 gap-3 p-4 pt-6">
        {Array.from({ length: 12 }, (_, i) =>
          i === 5 ? (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="flex aspect-square w-full animate-pulse items-center justify-center rounded-xl bg-foreground text-background">
                <Zap size={18} />
              </span>
              <span className="text-[8px] font-bold">Série</span>
            </div>
          ) : (
            <span key={i} className="aspect-square w-full rounded-xl bg-secondary" />
          ),
        )}
      </div>
    );
  }
  if (passo === 1) {
    return (
      <Pergunta titulo="Selecione o exercício:">
        <Opcao ativa>Agachamento livre</Opcao>
        <Opcao>Leg press</Opcao>
        <Opcao>Stiff</Opcao>
      </Pergunta>
    );
  }
  if (passo === 2 || passo === 3) {
    return (
      <Pergunta titulo={passo === 2 ? "Carga (kg)" : "Repetições"}>
        <p className="py-3 text-center text-4xl font-extrabold tabular-nums">{passo === 2 ? "85" : "6"}</p>
        {/* O atalho real já abre a carga preenchida com a última; em reps não
            mostra nada além do campo. */}
        <p className="text-center text-[11px] text-muted-foreground">
          {passo === 2 ? "Já vem com a sua última carga" : "\u00a0"}
        </p>
      </Pergunta>
    );
  }
  if (passo === 4) {
    return (
      <Pergunta titulo="Qualidade da série">
        <Opcao ativa>Boa</Opcao>
        <Opcao>Razoável</Opcao>
        <Opcao>Ruim</Opcao>
      </Pergunta>
    );
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background">
        <Check size={24} />
      </span>
      <p className="text-[15px] font-extrabold">Série registrada!</p>
      <p className="text-[11px] text-muted-foreground">Agachamento livre · 85 kg × 6</p>
      <p className="mt-2 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-bold tabular-nums">Descanso 2:00</p>
    </div>
  );
}

/** No bento de benefícios (só desktop): anima se a tela for larga e o movimento não estiver reduzido. */
export function AtalhoDemoDesktop() {
  const [animar, setAnimar] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnimar(
      window.matchMedia("(min-width: 768px)").matches &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);
  return <AtalhoDemo animar={animar} legenda={false} />;
}

/**
 * Demonstração do atalho do iPhone no hero mobile da LP: os passos de registrar
 * uma série sem abrir o app, em laço. É ilustração desenhada em código, não um
 * vídeo do Atalhos de verdade: os diálogos reais são do iOS e mudam de cara a
 * cada versão. A SEQUÊNCIA e os TEXTOS das perguntas são os do atalho
 * publicado (conferidos em 14/12/2026, Cérebro §7): mudou o atalho, mude aqui.
 *
 * Sem `animar` (reduced-motion, SSR, hidratação) fica parada no resultado.
 */
export function AtalhoDemo({ animar, legenda = true }: { animar: boolean; legenda?: boolean }) {
  const [passo, setPasso] = useState(PASSOS.length - 1);

  useEffect(() => {
    if (!animar) return;
    const ultimo = passo === PASSOS.length - 1;
    const id = window.setTimeout(
      () => setPasso((p) => (p + 1) % PASSOS.length),
      ultimo ? DURACAO_FINAL_MS : DURACAO_MS,
    );
    return () => window.clearTimeout(id);
  }, [animar, passo]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        role="img"
        aria-label="Demonstração do atalho no iPhone: toque no atalho, escolha o exercício, informe carga e repetições, diga a qualidade, e a série fica registrada sem abrir o app."
        className="h-[330px] w-[220px] overflow-hidden rounded-[2rem] border-[6px] border-secondary bg-background"
      >
        {/* `key` reinicia a animação de entrada a cada passo. */}
        <div key={passo} aria-hidden className="h-full animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Tela passo={passo} />
        </div>
      </div>

      <div aria-hidden className="flex flex-col items-center gap-2.5">
        <p className="text-[13px] font-bold">{PASSOS[passo]}</p>
        <div className="flex gap-1.5">
          {PASSOS.map((_, i) => (
            <span
              key={i}
              className={cn("h-1.5 rounded-full transition-all", i === passo ? "w-5 bg-foreground" : "w-1.5 bg-secondary")}
            />
          ))}
        </div>
      </div>

      {/* "no iPhone" é deliberado: Atalhos não existe no Android. */}
      {legenda && (
        <p className="text-xs text-muted-foreground">Atalho no iPhone. Registra a série sem abrir o app.</p>
      )}
    </div>
  );
}
