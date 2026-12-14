"use client";

import { ChevronDown } from "lucide-react";
import { GRUPOS_MUSCULARES, LABEL_GRUPO_MUSCULAR } from "@/lib/grupos-musculares";
import type { GrupoMuscular } from "@/lib/types";

// Badge neutro: o app é preto e branco e o nome do grupamento está sempre
// escrito. bg-foreground/10 e não bg-secondary, porque o badge mora dentro de
// uma row que já é bg-secondary e sumiria nela.
// Texto sempre text-foreground: o cinza sobre este fundo dá 3,9:1. O estado
// vazio se distingue pelo peso.
const CLASSES_COM_GRUPO = "bg-foreground/10 text-foreground font-semibold";
const CLASSES_SEM_GRUPO = "bg-foreground/10 text-foreground font-normal";

interface Props {
  value: GrupoMuscular | null;
  onChange: (grupo: GrupoMuscular) => void;
}

export function GrupoMuscularSelect({ value, onChange }: Props) {
  const classes = value ? CLASSES_COM_GRUPO : CLASSES_SEM_GRUPO;

  return (
    // O <select> nativo segue sendo o controle real, só invisível por cima do
    // badge, no iPhone isso abre o seletor nativo do iOS, melhor que qualquer
    // dropdown desenhado à mão. O badge não pode ser o próprio <select> porque
    // o Chrome dimensiona select pela opção mais larga ("Posterior de coxa"),
    // e o badge precisa ter a largura do rótulo atual.
    <span className="relative inline-flex w-fit">
      <select
        aria-label="Grupamento muscular"
        value={value ?? ""}
        onChange={(e) => {
          if (e.target.value) onChange(e.target.value as GrupoMuscular);
        }}
        // -inset-y-2 estica só a área de toque: o badge tem 28px de altura, o
        // alvo fica com 44px sem mudar o visual.
        className="peer absolute inset-x-0 -inset-y-2 z-10 cursor-pointer appearance-none opacity-0"
      >
        <option value="" disabled>
          Escolher grupamento
        </option>
        {GRUPOS_MUSCULARES.map((grupo) => (
          <option key={grupo} value={grupo}>
            {LABEL_GRUPO_MUSCULAR[grupo]}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className={`pointer-events-none inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[13px] leading-none peer-active:opacity-70 peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${classes}`}
      >
        {value ? LABEL_GRUPO_MUSCULAR[value] : "Escolher grupamento"}
        <ChevronDown className="opacity-60" size={13} />
      </span>
    </span>
  );
}
