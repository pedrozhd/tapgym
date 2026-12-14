"use client";

import { useState, type HTMLAttributes } from "react";
import { ChevronRight, GripVertical, Link2 } from "lucide-react";
import { BlurCommitInput } from "@/components/ui/blur-commit-input";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TypographyEyebrow, TypographyH4, TypographyMuted } from "@/components/ui/typography";
import { DescansoSelect, rotuloDescanso } from "@/components/treino/descanso-select";
import { GrupoMuscularSelect } from "@/components/treino/grupo-muscular-select";
import { RemoverExercicioDialog } from "@/components/treino/remover-exercicio-dialog";
import { VariacaoControl } from "@/components/treino/variacao-control";
import { LABEL_GRUPO_MUSCULAR } from "@/lib/grupos-musculares";
import type { ExercicioVariacao, ExercicioVariacaoDia, GrupoMuscular } from "@/lib/types";

interface TreinoExercicioRowProps {
  nome: string;
  numSeries: number;
  repMin: number;
  repMax: number;
  grupoMuscular: GrupoMuscular | null;
  onGrupoMuscularChange: (grupo: GrupoMuscular) => void;
  /** Nomes de outros treinos que também usam este mesmo exercício (histórico compartilhado). */
  compartilhadoCom: string[];
  onRename: (nome: string) => void;
  onNumSeriesChange: (value: number) => void;
  onRepMinChange: (value: number) => void;
  onRepMaxChange: (value: number) => void;
  /** Descanso entre séries, em segundos. `null` = sem timer no atalho. */
  descansoSegundos: number | null;
  onDescansoChange: (value: number | null) => Promise<void>;
  onDesvincular: () => void;
  onApagarDefinitivamente: () => void;
  variacoes: ExercicioVariacao[];
  variacoesDia: ExercicioVariacaoDia[];
  /** Variação gravada para hoje; o atalho lê isto. */
  variacaoHojeId: string | null;
  onEscolherVariacaoHoje: (variacaoId: string | null) => Promise<void>;
  onAddVariacao: (nome: string) => Promise<void>;
  onRenameVariacao: (variacaoId: string, nome: string) => Promise<void>;
  onRemoveVariacao: (variacaoId: string) => Promise<void>;
  dragHandleProps?: HTMLAttributes<HTMLButtonElement>;
}

export function TreinoExercicioRow({
  nome,
  numSeries,
  repMin,
  repMax,
  grupoMuscular,
  onGrupoMuscularChange,
  compartilhadoCom,
  onRename,
  onNumSeriesChange,
  onRepMinChange,
  onRepMaxChange,
  descansoSegundos,
  onDescansoChange,
  onDesvincular,
  onApagarDefinitivamente,
  variacoes,
  variacoesDia,
  variacaoHojeId,
  onEscolherVariacaoHoje,
  onAddVariacao,
  onRenameVariacao,
  onRemoveVariacao,
  dragHandleProps,
}: TreinoExercicioRowProps) {
  const [editando, setEditando] = useState(false);
  const [confirmandoRemocao, setConfirmandoRemocao] = useState(false);

  const resumo = [
    numSeries
      ? repMin && repMax
        ? `${numSeries} × ${repMin} a ${repMax}`
        : `${numSeries} ${numSeries === 1 ? "série" : "séries"}`
      : null,
    descansoSegundos ? rotuloDescanso(descansoSegundos) : null,
    grupoMuscular ? LABEL_GRUPO_MUSCULAR[grupoMuscular] : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    // Linha de leitura: nome e prescrição resumida. A edição mora na folha que
    // abre ao tocar, onde os campos têm tamanho de dedo. Antes a linha inteira
    // era um formulário sempre aberto, com inputs de 28px e três seletores.
    <div className="flex items-center rounded-2xl bg-card">
      <button
        type="button"
        aria-label="Arrastar para reordenar"
        className="flex h-full min-h-[60px] w-10 flex-none touch-none items-center justify-center text-muted-foreground active:opacity-60"
        {...dragHandleProps}
      >
        <GripVertical size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setEditando(true)}
        aria-label={`Editar ${nome || "exercício"}`}
        className="flex min-h-[60px] min-w-0 flex-1 items-center justify-between gap-2 py-3 pr-4 text-left active:opacity-80"
      >
        <span className="min-w-0">
          <TypographyH4 className="truncate leading-tight">{nome || "Exercício sem nome"}</TypographyH4>
          <TypographyMuted className="mt-0.5 truncate">{resumo || "Toque para definir séries e reps"}</TypographyMuted>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
          {compartilhadoCom.length > 0 && (
            <Link2 size={14} aria-label={`Mesmo exercício também em: ${compartilhadoCom.join(", ")}`} />
          )}
          <ChevronRight size={18} aria-hidden="true" />
        </span>
      </button>

      <Sheet open={editando} onOpenChange={setEditando}>
        <SheetContent side="bottom" className="mx-auto w-full max-w-[430px] rounded-t-3xl border-border bg-card">
          <SheetHeader>
            <SheetTitle>Editar exercício</SheetTitle>
            <SheetDescription>
              {compartilhadoCom.length > 0
                ? `Também está em: ${compartilhadoCom.join(", ")}. O nome e o grupamento mudam nos dois.`
                : "As mudanças são salvas ao sair de cada campo."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex max-h-[70vh] flex-col gap-3 overflow-y-auto px-4 pb-4">
            <BlurCommitInput
              value={nome}
              onCommit={onRename}
              placeholder="Nome do exercício"
              aria-label="Nome do exercício"
              className="h-12 rounded-2xl border-border bg-secondary px-3.5 text-base font-semibold"
            />

            <div className="grid grid-cols-3 gap-2">
              {[
                { rotulo: "Séries", valor: numSeries, placeholder: "3", onCommit: onNumSeriesChange },
                { rotulo: "Reps mín", valor: repMin, placeholder: "5", onCommit: onRepMinChange },
                { rotulo: "Reps máx", valor: repMax, placeholder: "8", onCommit: onRepMaxChange },
              ].map((campo) => (
                <label key={campo.rotulo} className="flex flex-col gap-1.5 rounded-2xl bg-secondary p-3">
                  <TypographyEyebrow>{campo.rotulo}</TypographyEyebrow>
                  <BlurCommitInput
                    value={campo.valor ? String(campo.valor) : ""}
                    onCommit={(v) => campo.onCommit(Number(v) || 0)}
                    inputMode="numeric"
                    placeholder={campo.placeholder}
                    className="h-11 border-none bg-transparent px-0 text-center text-2xl font-extrabold tabular-nums shadow-none"
                  />
                </label>
              ))}
            </div>

            {/* DescansoSelect devolve null fora do iOS e some daqui sem deixar
                buraco. */}
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-secondary px-3.5 py-3.5">
              <GrupoMuscularSelect value={grupoMuscular} onChange={onGrupoMuscularChange} />
              <DescansoSelect value={descansoSegundos} onChange={onDescansoChange} />
              <VariacaoControl
                nomeExercicio={nome}
                variacoes={variacoes}
                variacoesDia={variacoesDia}
                variacaoHojeId={variacaoHojeId}
                onEscolherVariacaoHoje={onEscolherVariacaoHoje}
                onAddVariacao={onAddVariacao}
                onRenameVariacao={onRenameVariacao}
                onRemoveVariacao={onRemoveVariacao}
              />
            </div>

            <Button onClick={() => setEditando(false)} className="h-[52px] w-full text-[15px] font-bold">
              Pronto
            </Button>
            <Button
              variant="ghost"
              onClick={() => setConfirmandoRemocao(true)}
              className="h-11 w-full text-[13px] text-destructive hover:text-destructive"
            >
              Remover do treino
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <RemoverExercicioDialog
        open={confirmandoRemocao}
        onOpenChange={setConfirmandoRemocao}
        nomeExercicio={nome}
        onDesvincular={onDesvincular}
        onApagarDefinitivamente={onApagarDefinitivamente}
      />
    </div>
  );
}
