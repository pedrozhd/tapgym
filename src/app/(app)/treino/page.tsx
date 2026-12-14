"use client";

import { useState } from "react";
import { FileDown, Plus } from "lucide-react";
import { AppHeader } from "@/components/layout/app-header";
import { SemanaFaixa, TrocarTreinoDialog } from "@/components/treino/semana-card";
import { TreinoDiaCard } from "@/components/treino/treino-dia-card";
import { Button } from "@/components/ui/button";
import { SoftCard } from "@/components/ui/soft-card";
import { TypographyEyebrow, TypographyH4, TypographyMuted } from "@/components/ui/typography";
import { exportarTreinosPdf } from "@/lib/export-treino-pdf";
import { useAppStore } from "@/lib/store";
import { DIAS_SEMANA } from "@/lib/semana";
import { getDataLocalISO, getDiaSemanaNoFuso } from "@/lib/timezone";
import type { Exercicio, TreinoExercicio } from "@/lib/types";

export default function MeuTreinoPage() {
  const {
    treinos,
    treinoExercicios,
    exercicios,
    series,
    loading,
    addTreino,
    renameTreino,
    removeTreino,
    addExercicioATreino,
    vincularExercicioExistente,
    renameExercicio,
    updatePrescricao,
    removeExercicioDoTreino,
    excluirExercicioDefinitivamente,
    reordenarExerciciosDoTreino,
    setTreinoDoDia,
    updateGrupoMuscular,
    exercicioVariacoes,
    exercicioVariacoesDia,
    addVariacaoExercicio,
    renameVariacaoExercicio,
    removeVariacaoExercicio,
    setVariacaoDoDia,
  } = useAppStore();

  const [exportando, setExportando] = useState(false);
  const [erroExport, setErroExport] = useState<string | null>(null);

  const treinosOrdenados = [...treinos].sort((a, b) => a.ordem - b.ordem);
  const hojeISO = getDataLocalISO(new Date());

  // Um treino por vez: o do dia tocado na faixa, ou um treino que ainda não
  // está em dia nenhum (escolhido na lista "fora da semana").
  const [diaSel, setDiaSel] = useState(() => getDiaSemanaNoFuso(new Date()));
  const [treinoSoltoId, setTreinoSoltoId] = useState<string | null>(null);
  const [trocandoDia, setTrocandoDia] = useState<number | null>(null);
  const [treinoNovoApos, setTreinoNovoApos] = useState<Set<string> | null>(null);

  // Depois de criar: o store recarrega e o treino novo é o único id que não
  // existia antes. Ajustado no render, sem efeito, pra não custar um commit.
  if (treinoNovoApos) {
    const novo = treinos.find((t) => !treinoNovoApos.has(t.id));
    if (novo) {
      setTreinoNovoApos(null);
      setTreinoSoltoId(novo.id);
    }
  }

  const treinosSoltos = treinosOrdenados.filter((t) => t.dias_semana.length === 0);
  const treinoSolto = treinosSoltos.find((t) => t.id === treinoSoltoId) ?? null;
  const treinoAtual = treinoSolto ?? treinosOrdenados.find((t) => t.dias_semana.includes(diaSel)) ?? null;
  const rotuloDia = DIAS_SEMANA.find((d) => d.valor === diaSel)?.label ?? "";

  const exerciciosDoTreinoAtual = treinoAtual
    ? treinoExercicios
        .filter((te) => te.treino_id === treinoAtual.id)
        .map((te) => ({ ...te, exercicio: exercicios.find((e) => e.id === te.exercicio_id) }))
        .filter((te): te is TreinoExercicio & { exercicio: Exercicio } => te.exercicio !== undefined)
        .sort((a, b) => a.ordem - b.ordem)
        .map((te) => ({
          ...te,
          compartilhadoCom: treinoExercicios
            .filter((outro) => outro.exercicio_id === te.exercicio_id && outro.treino_id !== treinoAtual.id)
            .map((outro) => treinos.find((t) => t.id === outro.treino_id)?.nome || "Sem nome"),
        }))
    : [];

  function handleExportarPdf() {
    setErroExport(null);
    setExportando(true);
    try {
      exportarTreinosPdf(treinos, treinoExercicios, exercicios, series);
    } catch (err) {
      console.error("Falha ao exportar PDF do treino:", err);
      setErroExport("Não foi possível gerar o PDF. Tente de novo.");
    } finally {
      setExportando(false);
    }
  }

  if (loading) {
    return (
      <>
        <AppHeader variant="title" title="Meu Treino" />
        <main className="flex flex-1 items-center justify-center px-8">
          <TypographyMuted className="text-center">Carregando...</TypographyMuted>
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader variant="title" title="Meu Treino" />
      <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-2 pb-6">
        {treinosOrdenados.length > 0 && (
          <SemanaFaixa
            treinos={treinosOrdenados}
            diaSelecionado={treinoSolto ? null : diaSel}
            onSelecionar={(dia) => {
              setDiaSel(dia);
              setTreinoSoltoId(null);
            }}
          />
        )}

        {treinosOrdenados.length > 0 && (
          <div className="flex items-center justify-between gap-3">
            <TypographyEyebrow>{treinoSolto ? "Fora da semana" : rotuloDia}</TypographyEyebrow>
            {!treinoSolto && (
              <Button variant="secondary" onClick={() => setTrocandoDia(diaSel)} className="h-11 px-4 text-[13px]">
                {treinoAtual ? "Trocar treino" : "Escolher treino"}
              </Button>
            )}
          </div>
        )}

        {treinoAtual ? (
          <TreinoDiaCard
            key={treinoAtual.id}
            nome={treinoAtual.nome}
            exercicios={exerciciosDoTreinoAtual}
            todosExercicios={exercicios}
            variacoes={exercicioVariacoes}
            variacoesDia={exercicioVariacoesDia}
            onRename={(nome) => renameTreino(treinoAtual.id, nome)}
            onRemoveDia={() => removeTreino(treinoAtual.id)}
            onAddExercicio={() => addExercicioATreino(treinoAtual.id)}
            onVincularExercicioExistente={(exercicioId) => vincularExercicioExistente(treinoAtual.id, exercicioId)}
            onRenameExercicio={renameExercicio}
            onPrescricaoChange={updatePrescricao}
            onReordenarExercicios={reordenarExerciciosDoTreino}
            onDesvincularExercicio={removeExercicioDoTreino}
            onApagarExercicioDefinitivamente={excluirExercicioDefinitivamente}
            onGrupoMuscularChange={updateGrupoMuscular}
            onAddVariacao={async (exercicioId, nome) => {
              const id = await addVariacaoExercicio(exercicioId, nome);
              if (id) await setVariacaoDoDia(exercicioId, hojeISO, id);
            }}
            onRenameVariacao={renameVariacaoExercicio}
            onRemoveVariacao={removeVariacaoExercicio}
            onEscolherVariacaoHoje={(exercicioId, variacaoId) =>
              setVariacaoDoDia(exercicioId, hojeISO, variacaoId)
            }
            hojeISO={hojeISO}
          />
        ) : (
          <SoftCard className="flex flex-col items-center gap-1.5 p-6 text-center">
            <TypographyH4>{treinosOrdenados.length === 0 ? "Nenhum treino cadastrado ainda" : "Dia de descanso"}</TypographyH4>
            <TypographyMuted className="max-w-[28ch]">
              {treinosOrdenados.length === 0
                ? "Crie seu primeiro treino e depois escolha em que dias ele cai."
                : "Nenhum treino neste dia. Toque em “Escolher treino” para agendar um."}
            </TypographyMuted>
          </SoftCard>
        )}

        {treinosSoltos.length > 0 && (
          <section className="flex flex-col gap-2.5">
            <TypographyEyebrow>Treinos fora da semana</TypographyEyebrow>
            <div className="flex flex-wrap gap-2">
              {treinosSoltos.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTreinoSoltoId(t.id)}
                  aria-pressed={t.id === treinoSolto?.id}
                  className={
                    t.id === treinoSolto?.id
                      ? "min-h-11 rounded-full bg-foreground px-4 text-[13px] font-bold text-background"
                      : "min-h-11 rounded-full bg-card px-4 text-[13px] font-bold active:opacity-80"
                  }
                >
                  {t.nome || "Treino sem nome"}
                </button>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={async () => {
              const antes = new Set(treinos.map((t) => t.id));
              await addTreino();
              // O treino novo nasce sem dia; abre ele direto pra pessoa nomear
              // e montar, em vez de deixá-la procurar na lista de fora da semana.
              setTreinoNovoApos(antes);
            }}
            className="h-[52px] w-full text-[15px] font-bold"
          >
            <Plus data-icon="inline-start" />
            Novo treino
          </Button>
          {treinosOrdenados.length > 0 && (
            <Button
              type="button"
              variant="outline"
              disabled={exportando}
              onClick={handleExportarPdf}
              className="h-[52px] w-full text-[15px] font-bold"
            >
              <FileDown data-icon="inline-start" />
              {exportando ? "Gerando…" : "Exportar PDF"}
            </Button>
          )}
          {erroExport && <TypographyMuted className="text-center text-destructive">{erroExport}</TypographyMuted>}
        </div>
      </main>

      <TrocarTreinoDialog
        dia={trocandoDia}
        treinos={treinosOrdenados}
        onOpenChange={(open) => !open && setTrocandoDia(null)}
        onEscolher={setTreinoDoDia}
      />
    </>
  );
}
