"use client";

import { AppHeader } from "@/components/layout/app-header";
import { useState } from "react";
import Link from "next/link";
import { ExercicioRow } from "@/components/dashboard/exercicio-row";
import { FrequenciaCard } from "@/components/dashboard/frequencia-card";
import { VolumeSeriesPorGrupoCard } from "@/components/dashboard/volume-series-por-grupo-card";
import { Badge } from "@/components/ui/badge";
import { TypographyH4, TypographyMuted, TypographySectionTitle } from "@/components/ui/typography";
import {
  formatCarga,
  getDashboardData,
  getFrequenciaSemanal,
  getRecordesRecentes,
  getResumoExercicio,
  getTreinoDeHoje,
} from "@/lib/dashboard";
import { APP_TIMEZONE } from "@/lib/timezone";
import { useAppStore } from "@/lib/store";
import type { Exercicio } from "@/lib/types";

// Aba "Progresso": constância (frequência das últimas semanas), recordes de
// carga recentes, volume por grupo e a lista de exercícios que leva ao
// histórico de cada um.
export default function ExerciciosPage() {
  const { treinos, treinoExercicios, exercicios, series, loading } = useAppStore();
  const [abaId, setAbaId] = useState<string | null>(null);

  if (loading) {
    return (
      <>
        <AppHeader variant="title" title="Progresso" />
        <main className="flex flex-1 items-center justify-center px-8">
          <TypographyMuted className="text-center">Carregando...</TypographyMuted>
        </main>
      </>
    );
  }

  const treinosOrdenados = [...treinos].sort((a, b) => a.ordem - b.ordem);
  const idsComTreino = new Set(treinoExercicios.map((te) => te.exercicio_id));

  const grupos = treinosOrdenados
    .map((treino) => ({
      treino,
      exercicios: treinoExercicios
        .filter((te) => te.treino_id === treino.id)
        .sort((a, b) => a.ordem - b.ordem)
        .map((te) => exercicios.find((e) => e.id === te.exercicio_id))
        .filter((e): e is Exercicio => e !== undefined),
    }))
    .filter((g) => g.exercicios.length > 0);

  const semTreino = exercicios.filter((e) => !idsComTreino.has(e.id));
  const abas = [
    ...grupos.map((g) => ({ id: g.treino.id, nome: g.treino.nome || "Treino sem nome", exercicios: g.exercicios })),
    ...(semTreino.length > 0 ? [{ id: "sem-treino", nome: "Sem treino", exercicios: semTreino }] : []),
  ];
  // Sem escolha feita, abre no treino de hoje; em dia de descanso, no primeiro.
  const abaAtual =
    abas.find((a) => a.id === abaId) ?? abas.find((a) => a.id === getTreinoDeHoje(treinos)?.id) ?? abas[0];
  const dashboard = getDashboardData(treinos, treinoExercicios, exercicios, series);
  const frequencia = getFrequenciaSemanal(series, treinos);
  const recordes = getRecordesRecentes(exercicios, series);

  return (
    <>
      <AppHeader variant="title" title="Progresso" />
      <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-2 pb-6">
        {exercicios.length === 0 ? (
          <TypographyMuted className="flex-1 py-10 text-center">
            Nenhum exercício cadastrado ainda. Adicione em &ldquo;Meu Treino&rdquo;.
          </TypographyMuted>
        ) : (
          <>
            <FrequenciaCard
              semanas={frequencia.semanas}
              totalTreinos={frequencia.totalTreinos}
              sequencia={frequencia.sequencia}
            />

            <section className="flex flex-col gap-2.5">
              <TypographySectionTitle>Recordes recentes</TypographySectionTitle>
              {recordes.length === 0 ? (
                <TypographyMuted className="rounded-2xl bg-card px-4 py-5 text-center">
                  Quando você superar sua maior carga num exercício, o recorde aparece aqui.
                </TypographyMuted>
              ) : (
                recordes.map((r) => (
                  <Link
                    key={r.exercicioId}
                    href={`/exercicio/${r.exercicioId}`}
                    className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3.5 active:opacity-80"
                  >
                    <span className="min-w-0">
                      <TypographyH4 className="truncate leading-tight">{r.nome}</TypographyH4>
                      <TypographyMuted className="mt-0.5">
                        {formatCarga(r.carga)} kg × {r.reps} ·{" "}
                        {new Date(r.data).toLocaleDateString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          timeZone: APP_TIMEZONE,
                        })}
                      </TypographyMuted>
                    </span>
                    <Badge variant="primary" appearance="solid">
                      Recorde
                    </Badge>
                  </Link>
                ))
              )}
            </section>

            <VolumeSeriesPorGrupoCard
              volumes={dashboard.volumeSeriesPorGrupo}
              exerciciosSemGrupo={dashboard.exerciciosSemGrupo}
            />
            {/* Um treino por vez, escolhido nas abas: empilhar todos fazia a
                página crescer sem fim pra quem tem muitos treinos. */}
            <section className="flex flex-col gap-2.5">
              <TypographySectionTitle>Exercícios</TypographySectionTitle>
              {abas.length > 1 && (
                <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
                  {abas.map((aba) => (
                    <button
                      key={aba.id}
                      type="button"
                      onClick={() => setAbaId(aba.id)}
                      aria-pressed={aba.id === abaAtual?.id}
                      className={
                        aba.id === abaAtual?.id
                          ? "min-h-11 shrink-0 rounded-full bg-foreground px-4 text-[13px] font-bold text-background"
                          : "min-h-11 shrink-0 rounded-full bg-card px-4 text-[13px] font-bold active:opacity-80"
                      }
                    >
                      {aba.nome}
                    </button>
                  ))}
                </div>
              )}
              <div key={abaAtual?.id} className="flex flex-col gap-2.5 duration-200 animate-in fade-in slide-in-from-bottom-1">
                {abaAtual?.exercicios.map((ex) => (
                  <ExercicioRow
                    key={ex.id}
                    exercicioId={ex.id}
                    {...getResumoExercicio(
                      ex.nome,
                      series.filter((serie) => serie.exercicio_id === ex.id),
                    )}
                  />
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </>
  );
}
