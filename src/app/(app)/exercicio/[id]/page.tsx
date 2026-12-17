"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppHeader } from "@/components/layout/app-header";
import { EditarSerieDialog } from "@/components/registro/editar-serie-dialog";
import { QualidadeIcon } from "@/components/registro/qualidade-icon";
import { SoftCard } from "@/components/ui/soft-card";
import { TypographyEyebrow, TypographyMuted, TypographySectionTitle } from "@/components/ui/typography";
import { formatCarga, getForcaEstimada } from "@/lib/dashboard";
import { contextoObservacaoDoDia, observacaoDoDia } from "@/lib/observacao-exercicio";
import { useAppStore } from "@/lib/store";
import { APP_TIMEZONE, getDataLocalISO } from "@/lib/timezone";
import type { Serie } from "@/lib/types";
import {
  classificacoesNoHistorico,
  nomeVariacao,
  seriesDaClassificacao,
  variacaoIdDoDia,
  variacoesDoExercicio,
} from "@/lib/variacao-exercicio";

function formatDataSerie(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: APP_TIMEZONE })
    .format(new Date(iso))
    .replace(".", "");
}

export default function ExercicioHistoricoPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const {
    exercicios,
    series,
    exercicioObservacoes,
    exercicioVariacoes,
    exercicioVariacoesDia,
    loading,
    updateSerie,
    removeSerie,
    salvarObservacaoExercicio,
    addVariacaoExercicio,
    setVariacaoDoDia,
  } = useAppStore();
  const [serieEditando, setSerieEditando] = useState<Serie | null>(null);
  const [filtroVariacao, setFiltroVariacao] = useState<"todas" | "padrao" | string>("todas");
  const obsEdicao = contextoObservacaoDoDia(exercicioObservacoes, serieEditando);

  const exercicio = exercicios.find((e) => e.id === params.id);
  const seriesFiltradas = seriesDaClassificacao(
    series,
    exercicioVariacoesDia,
    params.id,
    filtroVariacao,
  );
  const seriesAntigaPrimeiro = [...seriesFiltradas].sort((a, b) => a.data.localeCompare(b.data));
  const seriesRecentePrimeiro = [...seriesAntigaPrimeiro].reverse();
  const classificacoes = classificacoesNoHistorico(series, exercicioVariacoesDia, params.id);
  const mostrarFiltro = classificacoes.length >= 2;
  const forca = getForcaEstimada(seriesFiltradas);
  const umaCasa = (valor: number) => formatCarga(Math.round(valor * 10) / 10);
  const difForca = forca && forca.anterior !== null ? Math.round((forca.atual - forca.anterior) * 10) / 10 : null;

  if (loading) {
    return (
      <>
        <AppHeader variant="back" title="Histórico" onBack={() => router.back()} />
        <main className="flex flex-1 items-center justify-center px-8">
          <TypographyMuted className="text-center">Carregando...</TypographyMuted>
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader variant="back" title={exercicio?.nome || "Exercício"} onBack={() => router.back()} />
      <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-2 pb-6">
        {seriesRecentePrimeiro.length === 0 ? (
          <TypographyMuted className="flex-1 py-10 text-center">
            Nenhuma série registrada ainda para este exercício.
          </TypographyMuted>
        ) : (
          <>
            {forca && (
              <SoftCard className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <TypographyEyebrow>FORÇA ESTIMADA (1RM)</TypographyEyebrow>
                  <TypographyMuted className="mt-1 max-w-[26ch]">
                    Quanto você levantaria em uma repetição, pela melhor série da última sessão.
                  </TypographyMuted>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-2xl font-bold tabular-nums">{umaCasa(forca.atual)} kg</p>
                  <TypographyMuted>
                    {difForca === null
                      ? "primeira sessão"
                      : difForca === 0
                        ? "igual à anterior"
                        : `${difForca > 0 ? "+" : ""}${formatCarga(difForca)} kg na sessão`}
                  </TypographyMuted>
                  {forca.melhor > forca.atual && (
                    <TypographyMuted>melhor: {umaCasa(forca.melhor)} kg</TypographyMuted>
                  )}
                </div>
              </SoftCard>
            )}

            <SoftCard className="p-4">
              <div className="flex items-center justify-between gap-3">
                <TypographyEyebrow>CARGA E REPETIÇÕES</TypographyEyebrow>
                <div className="flex shrink-0 items-center gap-3 text-[11px] font-semibold text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-primary" />
                    Carga
                  </span>
                  <span className="flex items-center gap-1">
                    {/* Anel vazado: casa com a linha tracejada sem depender de cor. */}
                    <span className="h-2 w-2 rounded-full border-[1.5px] border-muted-foreground" />
                    Reps
                  </span>
                </div>
              </div>
              <div className="mt-3 h-[140px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={seriesAntigaPrimeiro} margin={{ top: 16, right: 10, bottom: 8, left: 10 }}>
                    <XAxis dataKey="data" hide />
                    <YAxis yAxisId="carga" hide domain={["dataMin - 5", "dataMax + 5"]} />
                    <YAxis yAxisId="reps" orientation="right" hide domain={["dataMin - 2", "dataMax + 2"]} />
                    <Tooltip
                      cursor={false}
                      contentStyle={{
                        background: "var(--popover)",
                        border: "1px solid var(--border)",
                        borderRadius: 16,
                        fontSize: 12,
                        color: "var(--popover-foreground)",
                      }}
                      labelFormatter={(value) => formatDataSerie(String(value))}
                      formatter={(value, name) =>
                        name === "reps"
                          ? [`${value} reps`, "Repetições"]
                          : [`${formatCarga(Number(value ?? 0))} kg`, "Carga"]
                      }
                    />
                    <Line
                      yAxisId="carga"
                      type="monotone"
                      dataKey="carga"
                      // var(--primary), não hex: a linha tem que acompanhar a
                      // bolinha da legenda, que usa bg-primary.
                      stroke="var(--primary)"
                      strokeWidth={2}
                      dot={(props: { cx?: number; cy?: number; index?: number }) => {
                        const isLast = props.index === seriesAntigaPrimeiro.length - 1;
                        if (!isLast || props.cx == null || props.cy == null) return <g key={props.index} />;
                        return (
                          <circle
                            key={props.index}
                            cx={props.cx}
                            cy={props.cy}
                            r={3}
                            fill="var(--primary)"
                          />
                        );
                      }}
                      activeDot={{ r: 4, fill: "var(--primary)" }}
                    />
                    <Line
                      yAxisId="reps"
                      type="monotone"
                      dataKey="reps"
                      stroke="var(--muted-foreground)"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={false}
                      activeDot={{ r: 4, fill: "var(--muted-foreground)" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </SoftCard>

            <section className="flex flex-col gap-2.5">
              <TypographySectionTitle>Todas as séries ({seriesRecentePrimeiro.length})</TypographySectionTitle>
              {mostrarFiltro && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFiltroVariacao("todas")}
                    className={`min-h-11 rounded-full px-3.5 text-[13px] font-semibold ${
                      filtroVariacao === "todas" ? "bg-foreground text-background" : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    Todas
                  </button>
                  {classificacoes.includes(null) && (
                    <button
                      type="button"
                      onClick={() => setFiltroVariacao("padrao")}
                      className={`min-h-11 rounded-full px-3.5 text-[13px] font-semibold ${
                        filtroVariacao === "padrao" ? "bg-foreground text-background" : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      Padrão
                    </button>
                  )}
                  {classificacoes
                    .filter((id): id is string => id !== null)
                    .sort((a, b) =>
                      (nomeVariacao(exercicioVariacoes, a) ?? "").localeCompare(
                        nomeVariacao(exercicioVariacoes, b) ?? "",
                        "pt-BR",
                        { sensitivity: "base" },
                      ),
                    )
                    .map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setFiltroVariacao(id)}
                        className={`min-h-11 rounded-full px-3.5 text-[13px] font-semibold ${
                          filtroVariacao === id ? "bg-foreground text-background" : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {nomeVariacao(exercicioVariacoes, id) ?? "Variação"}
                      </button>
                    ))}
                </div>
              )}
              <div className="flex flex-col gap-2">
                {/* A linha inteira abre a edição (que também apaga). Antes eram
                    dois botões de ícone de 14 e 15px, sem padding e a 8px um do
                    outro, o de apagar era destrutivo. */}
                {seriesRecentePrimeiro.map((s, i) => {
                  const dia = getDataLocalISO(new Date(s.data));
                  const anterior = seriesRecentePrimeiro[i - 1];
                  const diaAnterior = anterior ? getDataLocalISO(new Date(anterior.data)) : null;
                  const notaDoDia =
                    dia !== diaAnterior ? observacaoDoDia(exercicioObservacoes, params.id, dia) : null;
                  const variacaoNomeDoDia =
                    dia !== diaAnterior
                      ? nomeVariacao(exercicioVariacoes, variacaoIdDoDia(exercicioVariacoesDia, params.id, dia))
                      : null;
                  return (
                    <div key={s.id} className="flex flex-col gap-1.5">
                      {variacaoNomeDoDia && (
                        <TypographyMuted className="px-1 leading-snug">{variacaoNomeDoDia}</TypographyMuted>
                      )}
                      {notaDoDia && (
                        <TypographyMuted className="px-1 leading-snug">{notaDoDia.texto}</TypographyMuted>
                      )}
                      <button
                        type="button"
                        onClick={() => setSerieEditando(s)}
                        aria-label={`Editar série de ${formatDataSerie(s.data)}: ${formatCarga(s.carga)} kg por ${s.reps} repetições`}
                        className="flex min-h-11 w-full items-center justify-between rounded-2xl bg-card px-4 py-3 text-left active:opacity-70"
                      >
                        <span className="w-16 shrink-0 text-[13px] text-muted-foreground">{formatDataSerie(s.data)}</span>
                        <span className="flex-1 text-center text-[15px] font-bold">{formatCarga(s.carga)} kg</span>
                        <span className="flex shrink-0 items-center justify-end gap-2">
                          <span className="text-[13px] text-muted-foreground">× {s.reps}</span>
                          <QualidadeIcon qualidade={s.qualidade} />
                          <Pencil size={14} className="text-muted-foreground" aria-hidden="true" />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </main>

      <EditarSerieDialog
        serie={serieEditando}
        observacaoDia={obsEdicao.texto}
        ultimaObservacao={obsEdicao.ultima}
        variacoes={variacoesDoExercicio(exercicioVariacoes, params.id)}
        variacaoDiaId={
          serieEditando
            ? variacaoIdDoDia(exercicioVariacoesDia, serieEditando.exercicio_id, obsEdicao.dataISO)
            : null
        }
        onCreateVariacao={(nome) => addVariacaoExercicio(params.id, nome)}
        onOpenChange={(open) => !open && setSerieEditando(null)}
        onSave={async (serieId, carga, reps, qualidade, observacao, variacaoId) => {
          if (!serieEditando) return;
          await updateSerie(serieId, carga, reps, qualidade);
          await salvarObservacaoExercicio(serieEditando.exercicio_id, obsEdicao.dataISO, observacao);
          await setVariacaoDoDia(serieEditando.exercicio_id, obsEdicao.dataISO, variacaoId);
        }}
        onDelete={removeSerie}
      />
    </>
  );
}
