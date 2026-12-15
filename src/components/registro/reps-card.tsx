import { Minus, Plus } from "lucide-react";
import { BOTAO_PASSO } from "@/components/registro/carga-card";
import { TypographyEyebrow } from "@/components/ui/typography";

interface RepsCardProps {
  reps: number;
  repMin: number;
  repMax: number;
  onChange: (reps: number) => void;
}

// Menos e mais explícitos. Antes o card inteiro era um botão de +1 com um
// "menos" (span role=button) dentro dele: botão dentro de botão, ruim de
// teclado e de leitor de tela.
export function RepsCard({ reps, repMin, repMax, onChange }: RepsCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-secondary p-3">
      <TypographyEyebrow>REPS {repMin && repMax ? `(${repMin}–${repMax})` : ""}</TypographyEyebrow>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, reps - 1))}
          className={BOTAO_PASSO}
          aria-label="Diminuir repetições"
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <span
          aria-live="polite"
          aria-label={`${reps} repetições`}
          className="order-first col-span-2 flex h-11 min-w-0 items-center justify-center text-2xl font-extrabold tracking-tight tabular-nums"
        >
          {reps}
        </span>
        <button
          type="button"
          onClick={() => onChange(reps + 1)}
          className={BOTAO_PASSO}
          aria-label="Aumentar repetições"
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
