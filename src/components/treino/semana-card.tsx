"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DIAS_SEMANA } from "@/lib/semana";
import { cn } from "@/lib/utils";
import type { Treino } from "@/lib/types";

interface SemanaFaixaProps {
  treinos: Treino[];
  /** `null` quando a tela mostra um treino que não está em nenhum dia. */
  diaSelecionado: number | null;
  onSelecionar: (diaSemana: number) => void;
}

/**
 * A semana como faixa de sete dias no topo de Meu Treino. Tocar num dia mostra
 * o treino daquele dia logo abaixo. Antes era uma lista de sete linhas no fim
 * da página, longe dos treinos que ela agenda.
 */
export function SemanaFaixa({ treinos, diaSelecionado, onSelecionar }: SemanaFaixaProps) {
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {DIAS_SEMANA.map((d) => {
        const treino = treinos.find((t) => t.dias_semana.includes(d.valor));
        const ativo = d.valor === diaSelecionado;
        return (
          <button
            key={d.valor}
            type="button"
            onClick={() => onSelecionar(d.valor)}
            aria-pressed={ativo}
            aria-label={`${d.label}: ${treino ? treino.nome || "treino sem nome" : "descanso"}`}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl active:opacity-80",
              ativo ? "bg-foreground text-background" : "bg-card",
            )}
          >
            <span className={cn("text-[10px] font-bold", !ativo && "text-muted-foreground")}>{d.abrev}</span>
            {/* Duas letras do nome bastam pra reconhecer o treino; o nome
                inteiro aparece no título abaixo e no aria-label. */}
            <span className={cn("text-[13px] font-extrabold", !treino && !ativo && "text-muted-foreground")}>
              {treino ? (treino.nome.trim().slice(0, 2) || "?") : "·"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface TrocarTreinoDialogProps {
  /** Dia sendo agendado; `null` fecha o diálogo. */
  dia: number | null;
  treinos: Treino[];
  onOpenChange: (open: boolean) => void;
  onEscolher: (diaSemana: number, treinoId: string | null) => void;
}

/** Escolhe qual treino cai num dia da semana, ou descanso. */
export function TrocarTreinoDialog({ dia, treinos, onOpenChange, onEscolher }: TrocarTreinoDialogProps) {
  function escolher(treinoId: string | null) {
    if (dia !== null) onEscolher(dia, treinoId);
    onOpenChange(false);
  }

  return (
    <Dialog open={dia !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[340px] rounded-3xl border-border bg-card">
        <DialogHeader>
          <DialogTitle>{DIAS_SEMANA.find((d) => d.valor === dia)?.label}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => escolher(null)}
            className="rounded-2xl bg-secondary px-4 py-3 text-left text-sm font-medium text-muted-foreground"
          >
            Descanso
          </button>
          {treinos.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => escolher(t.id)}
              className="rounded-2xl bg-secondary px-4 py-3 text-left text-sm font-semibold"
            >
              {t.nome || "Treino sem nome"}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
