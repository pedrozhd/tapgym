"use client";

import { useEffect, useState } from "react";
import { TypographyEyebrow } from "@/components/ui/typography";

interface Props {
  /** Instante (ms) em que o descanso termina. */
  fim: number;
  /** Duração total, em segundos, só pra barra. */
  total: number;
  onFechar: () => void;
}

/**
 * Contagem do descanso depois de salvar uma série. Conta pelo relógio (`fim`),
 * não por ticks: o iPhone congela timers com a tela bloqueada, e ao voltar o
 * número tem que estar certo. Quem usa passa `key={fim}` pra reiniciar a cada
 * série.
 */
export function DescansoTimer({ fim, total, onFechar }: Props) {
  const [agora, setAgora] = useState(() => Date.now());
  const resta = Math.max(0, Math.ceil((fim - agora) / 1000));
  const acabou = resta === 0;

  useEffect(() => {
    if (acabou) {
      // Não existe no Safari do iPhone; onde existe, avisa sem olhar a tela.
      navigator.vibrate?.(200);
      return;
    }
    const id = window.setInterval(() => setAgora(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [acabou]);

  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-secondary px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <TypographyEyebrow>{acabou ? "DESCANSO CONCLUÍDO" : "DESCANSO"}</TypographyEyebrow>
          <p role="timer" className="text-2xl font-bold tabular-nums">
            {Math.floor(resta / 60)}:{String(resta % 60).padStart(2, "0")}
          </p>
        </div>
        <button
          type="button"
          onClick={onFechar}
          className="min-h-11 rounded-full bg-foreground/10 px-4 text-[13px] font-bold active:opacity-70"
        >
          {acabou ? "Fechar" : "Pular"}
        </button>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
        <div
          className="h-full origin-left bg-foreground transition-transform duration-300 ease-linear"
          style={{ transform: `scaleX(${Math.min(1, Math.max(0, (fim - agora) / (total * 1000)))})` }}
        />
      </div>
      {/* Só o fim é anunciado: ler cada segundo atropelaria o leitor de tela. */}
      <span className="sr-only" aria-live="polite">
        {acabou ? "Descanso concluído" : ""}
      </span>
    </div>
  );
}
