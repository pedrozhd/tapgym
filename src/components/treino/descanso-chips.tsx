"use client";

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
  onChange: (value: number | null) => void;
}

export function DescansoChips({ value, onChange }: DescansoChipsProps) {
  // Valor gravado fora dos presets (pelo SQL editor, ou por um preset que mude
  // depois) vira chip ativo extra. Sem isto ele sumiria da tela e a pessoa
  // leria "Nenhum" ativo enquanto o atalho continua tocando o timer.
  const foraDosPresets = value !== null && !PRESETS.some((p) => p.valor === value);
  const opcoes = foraDosPresets ? [...PRESETS, { valor: value, rotulo: rotuloDe(value) }] : PRESETS;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="shrink-0 text-xs text-muted-foreground">Descanso</span>
      {opcoes.map((p) => (
        <button
          key={String(p.valor)}
          type="button"
          onClick={() => onChange(p.valor)}
          aria-pressed={p.valor === value}
          className={`min-h-11 rounded-full px-3.5 text-[13px] font-semibold ${
            p.valor === value ? "bg-accent text-foreground" : "bg-secondary text-muted-foreground"
          }`}
        >
          {p.rotulo}
        </button>
      ))}
    </div>
  );
}
