import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { TypographyEyebrow } from "@/components/ui/typography";
import { formatCarga, parseCarga } from "@/lib/dashboard";

const PASSO_CARGA = 2.5;

/**
 * Botão de menos/mais dos blocos de carga e repetições, 44px de altura.
 * Ocupa meia linha, embaixo do número: lado a lado com ele sobravam ~34px pro
 * valor num celular de 390px, e "70.3" já aparecia cortado.
 */
export const BOTAO_PASSO =
  "flex h-11 w-full items-center justify-center rounded-full bg-foreground/10 text-foreground active:opacity-70";

interface CargaCardProps {
  carga: number;
  onChange: (carga: number) => void;
}

export function CargaCard({ carga, onChange }: CargaCardProps) {
  // Estado de texto separado do número: com `value={String(carga)}` puro, "17,"
  // vira 17 (parseFloat descarta a vírgula solta) e o input reescreve "17" no
  // lugar do que a pessoa acabou de digitar, comendo o dígito seguinte. Aqui só
  // resincroniza o texto quando `carga` mudou por fora da digitação (botões
  // +/- ou troca de exercício), comparado contra o número que a própria
  // digitação já produziu, então um "17," no meio da edição não é sobrescrito.
  const [texto, setTexto] = useState(carga === 0 ? "" : formatCarga(carga));
  const [cargaSincronizada, setCargaSincronizada] = useState(carga);

  if (carga !== cargaSincronizada) {
    setCargaSincronizada(carga);
    setTexto(carga === 0 ? "" : formatCarga(carga));
  }

  function onTextoChange(valor: string) {
    setTexto(valor);
    const nova = parseCarga(valor);
    setCargaSincronizada(nova);
    onChange(nova);
  }

  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-secondary p-3">
      <TypographyEyebrow>CARGA (KG)</TypographyEyebrow>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, Math.round((carga - PASSO_CARGA) * 10) / 10))}
          className={BOTAO_PASSO}
          aria-label="Diminuir carga"
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <Input
          value={texto}
          onChange={(e) => onTextoChange(e.target.value)}
          onBlur={() => setTexto(carga === 0 ? "" : formatCarga(carga))}
          inputMode="decimal"
          placeholder="0"
          aria-label="Carga em quilos"
          className="order-first col-span-2 h-11 min-w-0 rounded-xl border-none bg-transparent px-0 text-center text-2xl font-extrabold tracking-tight tabular-nums shadow-none"
        />
        <button
          type="button"
          onClick={() => onChange(Math.round((carga + PASSO_CARGA) * 10) / 10)}
          className={BOTAO_PASSO}
          aria-label="Aumentar carga"
        >
          <Plus size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
