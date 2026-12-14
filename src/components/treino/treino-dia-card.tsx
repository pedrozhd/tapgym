"use client";

import { useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Pencil, Trash2 } from "lucide-react";
import { AdicionarExercicioDialog } from "@/components/treino/adicionar-exercicio-dialog";
import { SortableTreinoExercicioRow } from "@/components/treino/sortable-treino-exercicio-row";
import { BlurCommitInput } from "@/components/ui/blur-commit-input";
import type { Exercicio, ExercicioVariacao, ExercicioVariacaoDia, GrupoMuscular, PrescricaoPatch, TreinoExercicioComExercicio } from "@/lib/types";
import { variacaoIdDoDia, variacoesDoExercicio } from "@/lib/variacao-exercicio";

interface TreinoDiaCardProps {
  nome: string;
  exercicios: TreinoExercicioComExercicio[];
  todosExercicios: Exercicio[];
  variacoes: ExercicioVariacao[];
  variacoesDia: ExercicioVariacaoDia[];
  onRename: (nome: string) => void;
  onRemoveDia: () => void;
  onAddExercicio: () => void;
  onVincularExercicioExistente: (exercicioId: string) => void;
  onRenameExercicio: (exercicioId: string, nome: string) => void;
  onPrescricaoChange: (treinoExercicioId: string, patch: PrescricaoPatch) => Promise<void>;
  onReordenarExercicios: (treinoExercicioIdsEmOrdem: string[]) => void;
  onDesvincularExercicio: (treinoExercicioId: string) => void;
  onApagarExercicioDefinitivamente: (exercicioId: string) => void;
  onGrupoMuscularChange: (exercicioId: string, grupo: GrupoMuscular) => void;
  onAddVariacao: (exercicioId: string, nome: string) => Promise<void>;
  onRenameVariacao: (variacaoId: string, nome: string) => Promise<void>;
  onRemoveVariacao: (variacaoId: string) => Promise<void>;
  onEscolherVariacaoHoje: (exercicioId: string, variacaoId: string | null) => Promise<void>;
  hojeISO: string;
}

export function TreinoDiaCard({
  nome,
  exercicios,
  todosExercicios,
  variacoes,
  variacoesDia,
  onRename,
  onRemoveDia,
  onAddExercicio,
  onVincularExercicioExistente,
  onRenameExercicio,
  onPrescricaoChange,
  onReordenarExercicios,
  onDesvincularExercicio,
  onApagarExercicioDefinitivamente,
  onGrupoMuscularChange,
  onAddVariacao,
  onRenameVariacao,
  onRemoveVariacao,
  onEscolherVariacaoHoje,
  hojeISO,
}: TreinoDiaCardProps) {
  const [editandoNome, setEditandoNome] = useState(false);
  const [adicionandoExercicio, setAdicionandoExercicio] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = exercicios.map((te) => te.id);
    const indiceAntigo = ids.indexOf(String(active.id));
    const indiceNovo = ids.indexOf(String(over.id));
    if (indiceAntigo === -1 || indiceNovo === -1) return;
    onReordenarExercicios(arrayMove(ids, indiceAntigo, indiceNovo));
  }

  const qtd = exercicios.length;
  const resumoExercicios =
    qtd === 0 ? "Nenhum exercício" : qtd === 1 ? "1 exercício" : `${qtd} exercícios`;

  return (
    // Sem card em volta e sem abrir/fechar: a tela mostra um treino por vez,
    // escolhido na faixa da semana, então a lista fica sempre à vista.
    <section className="flex flex-col gap-2.5 duration-200 animate-in fade-in slide-in-from-bottom-1">
      <div className="flex items-center gap-1">
        {editandoNome ? (
          <BlurCommitInput
            value={nome}
            onCommit={(novo) => {
              onRename(novo);
              setEditandoNome(false);
            }}
            onBlur={() => setEditandoNome(false)}
            placeholder="Nome do treino"
            aria-label="Nome do treino"
            autoFocus
            className="h-11 flex-1 border-none bg-transparent px-0 text-2xl font-extrabold tracking-tight shadow-none"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditandoNome(true)}
            aria-label={`Renomear treino ${nome || "sem nome"}`}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left active:opacity-80"
          >
            <span className="truncate text-2xl font-extrabold tracking-tight">{nome || "Treino sem nome"}</span>
            <Pencil size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        )}

        <span className="shrink-0 text-[13px] text-muted-foreground">{resumoExercicios}</span>

        <button
          type="button"
          onClick={() => {
            if (window.confirm(`Apagar o treino "${nome || "sem nome"}"? Isso não pode ser desfeito.`)) {
              onRemoveDia();
            }
          }}
          aria-label="Apagar treino"
          className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground active:opacity-70"
        >
          <Trash2 size={18} aria-hidden="true" />
        </button>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={exercicios.map((te) => te.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-2">
            {exercicios.map((te) => (
              <SortableTreinoExercicioRow
                key={te.id}
                id={te.id}
                nome={te.exercicio.nome}
                numSeries={te.num_series}
                repMin={te.rep_min}
                repMax={te.rep_max}
                compartilhadoCom={te.compartilhadoCom}
                onRename={(novoNome) => onRenameExercicio(te.exercicio_id, novoNome)}
                onNumSeriesChange={(v) => onPrescricaoChange(te.id, { num_series: v })}
                onRepMinChange={(v) => onPrescricaoChange(te.id, { rep_min: v })}
                onRepMaxChange={(v) => onPrescricaoChange(te.id, { rep_max: v })}
                descansoSegundos={te.descanso_segundos}
                onDescansoChange={(v) => onPrescricaoChange(te.id, { descanso_segundos: v })}
                onDesvincular={() => onDesvincularExercicio(te.id)}
                onApagarDefinitivamente={() => onApagarExercicioDefinitivamente(te.exercicio_id)}
                grupoMuscular={te.exercicio.grupo_muscular}
                onGrupoMuscularChange={(grupo) => onGrupoMuscularChange(te.exercicio_id, grupo)}
                variacoes={variacoesDoExercicio(variacoes, te.exercicio_id)}
                variacoesDia={variacoesDia}
                variacaoHojeId={variacaoIdDoDia(variacoesDia, te.exercicio_id, hojeISO)}
                onEscolherVariacaoHoje={(id) => onEscolherVariacaoHoje(te.exercicio_id, id)}
                onAddVariacao={(nome) => onAddVariacao(te.exercicio_id, nome)}
                onRenameVariacao={onRenameVariacao}
                onRemoveVariacao={onRemoveVariacao}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <button
        type="button"
        onClick={() => setAdicionandoExercicio(true)}
        className="min-h-11 w-full rounded-2xl border border-dashed border-input py-2.5 text-[13px] font-semibold text-muted-foreground active:opacity-80"
      >
        + Adicionar exercício
      </button>

      <AdicionarExercicioDialog
        open={adicionandoExercicio}
        onOpenChange={setAdicionandoExercicio}
        exercicios={todosExercicios}
        idsNesteTreino={new Set(exercicios.map((te) => te.exercicio_id))}
        variacoes={variacoes}
        onCriarNovo={onAddExercicio}
        onVincularExistente={onVincularExercicioExistente}
        onAddVariacao={onAddVariacao}
      />
    </section>
  );
}
