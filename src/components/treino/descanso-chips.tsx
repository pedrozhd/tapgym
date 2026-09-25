"use client";

import { useState } from "react";

/**
 * Presets em segundos. `null` é o desligado, e é um chip próprio: desligar tem
 * que ser um toque, não "apague o campo".
 *
 * Nunca use 0 para desligado. O atalho ramifica em "tem algum valor" e 0 tem
 * valor: dispararia um timer de zero segundo.
 */
const PRESETS: { valor: number | null; rotulo: string }[] = [
  { valor: null, rotulo: "Nenhum" },
  { valor: 45, rotulo: "45s" },
  { valor: 60, rotulo: "60s" },
  { valor: 90, rotulo: "90s" },
  { valor: 120, rotulo: "2min" },
  { valor: 180, rotulo: "3min" },
];

function rotuloDe(segundos: number) {
  return segundos % 60 === 0 ? `${segundos / 60}min` : `${segundos}s`;
}

interface DescansoChipsProps {
  value: number | null;
  onChange: (value: number | null) => Promise<void>;
}

export function DescansoChips({ value, onChange }: DescansoChipsProps) {
  // Estado otimista, igual ao seletor de variação nesta mesma row: gravar passa
  // por `updatePrescricao` -> `refresh()`, que refaz dez tabelas. Sem isto, na
  // rede da academia o chip não mexe por ~1s, a pessoa toca de novo, e o que o
  // banco guarda deixa de ser o que a tela mostra — ela lê um descanso e o
  // atalho dispara outro. `disabled` enquanto grava fecha essa corrida.
  const [local, setLocal] = useState(value);
  const [pendente, setPendente] = useState(false);

  // Resync quando o valor muda por fora (refresh, reordenação), ajustado
  // durante o render em vez de num efeito, para não custar um commit extra.
  if (!pendente && local !== value) {
    setLocal(value);
  }

  async function escolher(novo: number | null) {
    if (novo === local) return;
    setLocal(novo);
    setPendente(true);
    try {
      await onChange(novo);
    } finally {
      setPendente(false);
    }
  }

  // Valor gravado fora dos presets (pelo SQL editor, ou por um preset que mude
  // depois) vira chip ativo extra. Sem isto ele sumiria da tela e a pessoa
  // leria "Nenhum" ativo enquanto o atalho continua tocando o timer.
  const foraDosPresets = local !== null && !PRESETS.some((p) => p.valor === local);
  const opcoes = foraDosPresets ? [...PRESETS, { valor: local, rotulo: rotuloDe(local) }] : PRESETS;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="shrink-0 text-xs text-muted-foreground">Descanso</span>
      {opcoes.map((p) => (
        <button
          key={String(p.valor)}
          type="button"
          disabled={pendente}
          onClick={() => escolher(p.valor)}
          aria-pressed={p.valor === local}
          className={`min-h-11 rounded-full px-3.5 text-[13px] font-semibold active:opacity-80 ${
            p.valor === local ? "bg-accent text-foreground" : "bg-secondary text-muted-foreground"
          }`}
        >
          {p.rotulo}
        </button>
      ))}
    </div>
  );
}
