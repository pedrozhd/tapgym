"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/layout/app-header";
import { AccountSheet } from "@/components/layout/account-sheet";
import { AtalhoCard } from "@/components/dashboard/atalho-card";
import { TreinoDeHojeCard } from "@/components/dashboard/treino-de-hoje-card";
import { TrialAviso } from "@/components/dashboard/trial-aviso";
import { DescansoTimer } from "@/components/hoje/descanso-timer";
import { RegistrarSerieInline } from "@/components/hoje/registrar-serie-inline";
import { ResumoTreinoCard } from "@/components/hoje/resumo-treino-card";
import { SeriesDots } from "@/components/hoje/series-dots";
import { EditarSerieDialog } from "@/components/registro/editar-serie-dialog";
import { Button } from "@/components/ui/button";
import { SoftCard } from "@/components/ui/soft-card";
import { ToastPill } from "@/components/ui/toast-pill";
import { TypographyH4, TypographyMuted, TypographySectionTitle } from "@/components/ui/typography";
import { getDashboardData, getResumoDoTreino } from "@/lib/dashboard";
import { contextoObservacaoDoDia } from "@/lib/observacao-exercicio";
import { DIAS_SEMANA } from "@/lib/semana";
import { useAppStore } from "@/lib/store";
import { getDataLocalISO, getDiaSemanaNoFuso } from "@/lib/timezone";
import type { Qualidade, Serie, Treino } from "@/lib/types";
import { ultimaSerieDaClassificacao, variacaoIdDoDia, variacoesDoExercicio } from "@/lib/variacao-exercicio";

/** Próximo treino agendado depois de hoje, olhando até uma semana à frente. */
function proximoTreino(treinos: Treino[], hoje: Date): { treino: Treino; dia: string } | null {
  const diaHoje = getDiaSemanaNoFuso(hoje);
  for (let salto = 1; salto <= 7; salto++) {
    const dia = (diaHoje + salto) % 7;
    const treino = treinos.find((t) => t.dias_semana.includes(dia));
    if (treino) {
      const rotulo = salto === 1 ? "amanhã" : (DIAS_SEMANA.find((d) => d.valor === dia)?.label.toLowerCase() ?? "");
      return { treino, dia: rotulo };
    }
  }
  return null;
}

/**
 * Tela "Hoje": o treino do dia em lista, com o registro da série embutido no
 * exercício aberto. Substitui o Dashboard e a antiga aba Registro, que
 * obrigavam a trocar de aba entre ver o treino e gravar a série. Os números
 * (volume, evolução) foram pra aba Progresso.
 */
export default function HojePage() {
  const {
    treinos,
    treinoExercicios,
    exercicios,
    series,
    exercicioObservacoes,
    exercicioVariacoes,
    exercicioVariacoesDia,
    addSerie,
    updateSerie,
    removeSerie,
    salvarObservacaoExercicio,
    addVariacaoExercicio,
    setVariacaoDoDia,
    loading,
    userEmail,
    nome,
    updateNome,
  } = useAppStore();
  const [contaAberta, setContaAberta] = useState(false);
  // null = segue o primeiro exercício incompleto; um id = a pessoa escolheu.
  const [escolhidoId, setEscolhidoId] = useState<string | null>(null);
  const [serieEditando, setSerieEditando] = useState<Serie | null>(null);
  const [toast, setToast] = useState<{ msg: string; key: number } | null>(null);
  // Descanso em contagem depois da última série salva (fim em ms, total em s).
  const [descanso, setDescanso] = useState<{ fim: number; total: number } | null>(null);
  const toastKeyRef = useRef(0);

  function mostrarToast(msg: string) {
    toastKeyRef.current += 1;
    setToast({ msg, key: toastKeyRef.current });
    window.setTimeout(() => setToast(null), 1800);
  }

  // Enquanto carrega, userEmail já chega (vem da sessão local) mas nome ainda
  // não (precisa de uma consulta à tabela profiles), sem essa checagem, o
  // fallback pro e-mail aparecia por um instante a cada refresh, antes do
  // nome real carregar.
  const userName = loading
    ? ""
    : nome?.trim()
      ? nome.trim().split(" ")[0]
      : userEmail
        ? userEmail.split("@")[0]
        : "Você";

  function conteudo() {
    if (loading) {
      return <TypographyMuted className="flex-1 py-10 text-center">Carregando...</TypographyMuted>;
    }

    if (treinos.length === 0) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-center">
          <TypographyH4>Nenhum treino cadastrado ainda</TypographyH4>
          <TypographyMuted className="max-w-[26ch]">
            Crie seus treinos e defina sua semana para começar a registrar suas séries.
          </TypographyMuted>
          <Button render={<Link href="/treino" />} nativeButton={false} className="mt-2 h-11 px-5">
            Ir para Meu Treino
          </Button>
        </div>
      );
    }

    const agora = new Date();
    const dashboard = getDashboardData(treinos, treinoExercicios, exercicios, series, agora);

    if (!dashboard.treino) {
      const proximo = proximoTreino(treinos, agora);
      return (
        <>
          {/* Só depois de existir treino: o atalho depende de um treino com
              semana definida. O card se esconde sozinho fora do iOS e quando
              dispensado. */}
          <AtalhoCard />
          <SoftCard className="flex flex-col items-center gap-1.5 p-6 text-center">
            <TypographyH4>Hoje é seu dia de descanso 🎉</TypographyH4>
            <TypographyMuted className="max-w-[28ch]">
              {proximo
                ? `Próximo treino: ${proximo.treino.nome}, ${proximo.dia}.`
                : "Nenhum treino está agendado. Ajuste sua semana em “Meu Treino”."}
            </TypographyMuted>
            <Button
              render={<Link href="/exercicios" />}
              nativeButton={false}
              variant="secondary"
              className="mt-3 h-11 px-5"
            >
              Ver progresso
            </Button>
          </SoftCard>
        </>
      );
    }

    // Fuso fixo do app, não o do navegador, mantém "hoje" consistente com o
    // que a API (/api/hoje, rodando na Vercel em UTC) calcula.
    const hojeISO = getDataLocalISO(agora);
    const treinoId = dashboard.treino.id;
    const itens = treinoExercicios
      .filter((te) => te.treino_id === treinoId)
      .sort((a, b) => a.ordem - b.ordem)
      .flatMap((te) => {
        const exercicio = exercicios.find((e) => e.id === te.exercicio_id);
        if (!exercicio) return [];
        const seriesDeHoje = series
          .filter((s) => s.exercicio_id === te.exercicio_id && getDataLocalISO(new Date(s.data)) === hojeISO)
          .sort((a, b) => a.data.localeCompare(b.data));
        return [{ te, exercicio, seriesDeHoje }];
      });

    if (itens.length === 0) {
      return (
        <>
          <AtalhoCard />
          <TreinoDeHojeCard treino={dashboard.treino} progresso={dashboard.progressoHoje} />
          <TypographyMuted className="py-6 text-center">
            Nenhum exercício no treino de hoje. Adicione em &ldquo;Meu Treino&rdquo;.
          </TypographyMuted>
        </>
      );
    }

    const emFocoId = dashboard.exercicioEmFoco?.exercicioId ?? null;
    // A escolha só vale enquanto o exercício ainda existir no treino de hoje.
    const abertoId = itens.some((i) => i.te.exercicio_id === escolhidoId) ? escolhidoId : emFocoId;

    return (
      <>
        <AtalhoCard />
        <TreinoDeHojeCard treino={dashboard.treino} progresso={dashboard.progressoHoje} />

        {!emFocoId && (
          <ResumoTreinoCard
            treinoNome={dashboard.treino.nome}
            resumo={getResumoDoTreino(
              itens.map((i) => i.te.exercicio_id),
              exercicios,
              series,
              hojeISO,
            )}
          />
        )}

        <section className="flex flex-col gap-2.5">
          <TypographySectionTitle>Exercícios de hoje</TypographySectionTitle>
          {itens.map(({ te, exercicio, seriesDeHoje }) => {
            if (te.exercicio_id === abertoId) {
              const variacaoHojeId = variacaoIdDoDia(exercicioVariacoesDia, te.exercicio_id, hojeISO);
              return (
                <RegistrarSerieInline
                  key={te.exercicio_id}
                  exercicioId={te.exercicio_id}
                  nome={exercicio.nome}
                  numSeries={te.num_series}
                  repMin={te.rep_min}
                  repMax={te.rep_max}
                  ultima={ultimaSerieDaClassificacao(series, exercicioVariacoesDia, te.exercicio_id, variacaoHojeId)}
                  seriesDeHoje={seriesDeHoje}
                  onEditarSerie={setSerieEditando}
                  descanso={
                    descanso && (
                      <DescansoTimer
                        key={descanso.fim}
                        fim={descanso.fim}
                        total={descanso.total}
                        onFechar={() => setDescanso(null)}
                      />
                    )
                  }
                  onSalvar={async (carga: number, reps: number, qualidade: Qualidade) => {
                    try {
                      await addSerie(te.exercicio_id, carga, reps, qualidade);
                    } catch (erro) {
                      mostrarToast("Não deu pra salvar. Tenta de novo");
                      throw erro;
                    }
                    mostrarToast("Série salva ✓");
                    // A série que fecha o treino não abre descanso: não há
                    // próxima série esperando por ele.
                    const fechaOTreino =
                      seriesDeHoje.length < te.num_series &&
                      dashboard.progressoHoje.total - dashboard.progressoHoje.feitas === 1;
                    setDescanso(
                      te.descanso_segundos && !fechaOTreino
                        ? { fim: Date.now() + te.descanso_segundos * 1000, total: te.descanso_segundos }
                        : null,
                    );
                    // Fechou a meta deste exercício: solta a escolha pra lista
                    // abrir sozinha o próximo incompleto.
                    if (seriesDeHoje.length + 1 >= te.num_series) setEscolhidoId(null);
                  }}
                />
              );
            }

            const feito = seriesDeHoje.length >= te.num_series;
            return (
              <button
                key={te.exercicio_id}
                type="button"
                onClick={() => setEscolhidoId(te.exercicio_id)}
                aria-label={`Abrir ${exercicio.nome} para registrar série`}
                className="flex min-h-11 items-center justify-between gap-3 rounded-2xl bg-card px-4 py-3.5 text-left active:opacity-80"
              >
                <span className={feito ? "min-w-0 opacity-60" : "min-w-0"}>
                  <TypographyH4 className="truncate leading-tight">{exercicio.nome}</TypographyH4>
                  <TypographyMuted className="mt-0.5">
                    {te.num_series} {te.num_series === 1 ? "série" : "séries"}
                    {feito ? " · feito" : te.rep_min && te.rep_max ? ` · ${te.rep_min} a ${te.rep_max} reps` : ""}
                  </TypographyMuted>
                </span>
                <SeriesDots feitas={seriesDeHoje.length} total={te.num_series} />
              </button>
            );
          })}
        </section>
      </>
    );
  }

  const obsEdicao = contextoObservacaoDoDia(exercicioObservacoes, serieEditando);

  return (
    <>
      <AppHeader variant="dashboard" userName={userName} onAvatarClick={() => setContaAberta(true)} />
      <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 pt-2 pb-6">
        {/* Fora do conteúdo condicional de propósito: o prazo corre mesmo para
            quem ainda não cadastrou treino nenhum, e é justamente quem mais
            precisa saber que o relógio está andando. */}
        <TrialAviso />
        {conteudo()}
      </main>

      <ToastPill message={toast?.msg ?? null} toastKey={toast?.key ?? 0} />

      <EditarSerieDialog
        serie={serieEditando}
        observacaoDia={obsEdicao.texto}
        ultimaObservacao={obsEdicao.ultima}
        variacoes={serieEditando ? variacoesDoExercicio(exercicioVariacoes, serieEditando.exercicio_id) : []}
        variacaoDiaId={
          serieEditando ? variacaoIdDoDia(exercicioVariacoesDia, serieEditando.exercicio_id, obsEdicao.dataISO) : null
        }
        onCreateVariacao={(nomeVariacao) => {
          if (!serieEditando) throw new Error("Nenhuma série em edição");
          return addVariacaoExercicio(serieEditando.exercicio_id, nomeVariacao);
        }}
        onOpenChange={(open) => !open && setSerieEditando(null)}
        onSave={async (serieId, carga, reps, qualidade, observacao, variacaoId) => {
          if (!serieEditando) return;
          await updateSerie(serieId, carga, reps, qualidade);
          await salvarObservacaoExercicio(serieEditando.exercicio_id, obsEdicao.dataISO, observacao);
          await setVariacaoDoDia(serieEditando.exercicio_id, obsEdicao.dataISO, variacaoId);
        }}
        onDelete={removeSerie}
      />

      <AccountSheet
        open={contaAberta}
        onOpenChange={setContaAberta}
        email={userEmail}
        nome={nome}
        onUpdateNome={updateNome}
      />
    </>
  );
}
