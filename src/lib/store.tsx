"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import type {
  Aviso,
  Exercicio,
  ExercicioObservacao,
  ExercicioVariacao,
  ExercicioVariacaoDia,
  GrupoMuscular,
  PrescricaoPatch,
  Qualidade,
  Serie,
  Treino,
  TreinoExercicio,
} from "@/lib/types";
import { normalizarNomeVariacao, variacaoReferenciada } from "@/lib/variacao-exercicio";

/**
 * Client-side data layer backed by Supabase. Holds the app tables in
 * memory (refetched after every mutation, this app's data is small enough
 * that this is simpler and safer than hand-rolled optimistic patching) and
 * exposes the same shape `mock-store.tsx` used to, so Dashboard/Registro/
 * Meu Treino didn't need to change.
 *
 * Every write uses `.throwOnError()` so a failed insert/update/delete rejects
 * the returned promise instead of silently succeeding from the caller's point
 * of view, callers that show a "saved" confirmation must await and catch.
 */

interface AppDb {
  treinos: Treino[];
  exercicios: Exercicio[];
  treinoExercicios: TreinoExercicio[];
  series: Serie[];
  exercicioObservacoes: ExercicioObservacao[];
  exercicioVariacoes: ExercicioVariacao[];
  exercicioVariacoesDia: ExercicioVariacaoDia[];
  avisos: Aviso[];
  /** IDs de avisos já lidos pelo usuário atual. */
  avisosLidosIds: string[];
}

const EMPTY_DB: AppDb = {
  treinos: [],
  exercicios: [],
  treinoExercicios: [],
  series: [],
  exercicioObservacoes: [],
  exercicioVariacoes: [],
  exercicioVariacoesDia: [],
  avisos: [],
  avisosLidosIds: [],
};

interface AppStoreValue extends AppDb {
  loading: boolean;
  userEmail: string | null;
  nome: string | null;
  /** Fim do teste gratuito (ISO), ou null pra quem nunca teve teste. */
  trialEndsAt: string | null;
  subscriptionStatus: string | null;
  isLegacyFree: boolean;
  addSerie: (exercicioId: string, carga: number, reps: number, qualidade: Qualidade) => Promise<void>;
  updateSerie: (serieId: string, carga: number, reps: number, qualidade: Qualidade) => Promise<void>;
  removeSerie: (serieId: string) => Promise<void>;
  addTreino: () => Promise<void>;
  renameTreino: (treinoId: string, nome: string) => Promise<void>;
  removeTreino: (treinoId: string) => Promise<void>;
  moveTreino: (treinoId: string, direction: "up" | "down") => Promise<void>;
  addExercicioATreino: (treinoId: string) => Promise<void>;
  vincularExercicioExistente: (treinoId: string, exercicioId: string) => Promise<void>;
  renameExercicio: (exercicioId: string, nome: string) => Promise<void>;
  updateGrupoMuscular: (exercicioId: string, grupo: GrupoMuscular) => Promise<void>;
  /** Grava só as chaves passadas da prescrição daquela linha da ficha. */
  updatePrescricao: (treinoExercicioId: string, patch: PrescricaoPatch) => Promise<void>;
  removeExercicioDoTreino: (treinoExercicioId: string) => Promise<void>;
  excluirExercicioDefinitivamente: (exercicioId: string) => Promise<void>;
  reordenarExerciciosDoTreino: (treinoExercicioIdsEmOrdem: string[]) => Promise<void>;
  setTreinoDoDia: (diaSemana: number, treinoId: string | null) => Promise<void>;
  updateNome: (nome: string) => Promise<void>;
  /** Grava a nota do exercício naquela data civil (YYYY-MM-DD). Texto vazio apaga a linha. */
  salvarObservacaoExercicio: (exercicioId: string, data: string, texto: string) => Promise<void>;
  addVariacaoExercicio: (exercicioId: string, nome: string) => Promise<string | null>;
  renameVariacaoExercicio: (variacaoId: string, nome: string) => Promise<void>;
  removeVariacaoExercicio: (variacaoId: string) => Promise<void>;
  /** `variacaoId` null volta o dia para Padrão (apaga a row). */
  setVariacaoDoDia: (exercicioId: string, data: string, variacaoId: string | null) => Promise<void>;
  /** Idempotente: reabrir um aviso já lido não gera segunda linha nem segunda viagem de rede. */
  marcarAvisoLido: (avisoId: string) => Promise<void>;
  /** Rebusca as tabelas do Supabase, usado pra atualizar a tela sem dar F5. */
  refresh: () => Promise<void>;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [db, setDb] = useState<AppDb>(EMPTY_DB);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [nome, setNome] = useState<string | null>(null);
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null);
  const [isLegacyFree, setIsLegacyFree] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user.id ?? null);
      setUserEmail(data.session?.user.email ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null);
      setUserEmail(session?.user.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  const refresh = useCallback(async () => {
    const [
      treinosRes,
      exerciciosRes,
      treinoExerciciosRes,
      seriesRes,
      observacoesRes,
      variacoesRes,
      variacoesDiaRes,
      avisosRes,
      avisosLidosRes,
      profileRes,
    ] = await Promise.all([
        supabase.from("treinos").select("*").order("ordem"),
        supabase.from("exercicios").select("*"),
        supabase.from("treino_exercicios").select("*").order("ordem"),
        supabase.from("series").select("*").order("data"),
        supabase.from("exercicio_observacoes").select("*").order("data", { ascending: false }),
        supabase.from("exercicio_variacoes").select("*").order("nome"),
        supabase.from("exercicio_variacao_dia").select("*"),
        supabase.from("avisos").select("*").order("publicado_em", { ascending: false }),
        supabase.from("avisos_lidos").select("aviso_id"),
        supabase
          .from("profiles")
          .select("nome, trial_ends_at, subscription_status, is_legacy_free")
          .single(),
      ]);
    setDb({
      treinos: treinosRes.data ?? [],
      exercicios: exerciciosRes.data ?? [],
      treinoExercicios: treinoExerciciosRes.data ?? [],
      series: seriesRes.data ?? [],
      exercicioObservacoes: observacoesRes.data ?? [],
      exercicioVariacoes: variacoesRes.data ?? [],
      exercicioVariacoesDia: variacoesDiaRes.data ?? [],
      avisos: avisosRes.data ?? [],
      avisosLidosIds: (avisosLidosRes.data ?? []).map((l) => l.aviso_id),
    });
    setNome(profileRes.data?.nome ?? null);
    setTrialEndsAt(profileRes.data?.trial_ends_at ?? null);
    setSubscriptionStatus(profileRes.data?.subscription_status ?? null);
    setIsLegacyFree(Boolean(profileRes.data?.is_legacy_free));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    // Fetching from Supabase is inherently async, so there's no render-time
    // alternative here, this just re-fetches whenever the signed-in user changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (userId) refresh();
  }, [userId, refresh]);

  const value = useMemo<AppStoreValue>(
    () => ({
      ...db,
      loading,
      userEmail,
      nome,
      trialEndsAt,
      subscriptionStatus,
      isLegacyFree,

      async addSerie(exercicioId, carga, reps, qualidade) {
        await supabase.from("series").insert({ exercicio_id: exercicioId, carga, reps, qualidade }).throwOnError();
        await refresh();
      },

      async updateSerie(serieId, carga, reps, qualidade) {
        await supabase.from("series").update({ carga, reps, qualidade }).eq("id", serieId).throwOnError();
        await refresh();
      },

      async removeSerie(serieId) {
        await supabase.from("series").delete().eq("id", serieId).throwOnError();
        await refresh();
      },

      async addTreino() {
        if (!userId) return;
        await supabase.from("treinos").insert({ user_id: userId, nome: "", ordem: db.treinos.length }).throwOnError();
        await refresh();
      },

      async renameTreino(treinoId, nome) {
        await supabase.from("treinos").update({ nome }).eq("id", treinoId).throwOnError();
        await refresh();
      },

      async removeTreino(treinoId) {
        await supabase.from("treinos").delete().eq("id", treinoId).throwOnError();
        const restantes = db.treinos.filter((t) => t.id !== treinoId).sort((a, b) => a.ordem - b.ordem);
        await Promise.all(
          restantes.map((t, i) =>
            t.ordem === i ? null : supabase.from("treinos").update({ ordem: i }).eq("id", t.id).throwOnError(),
          ),
        );
        await refresh();
      },

      async moveTreino(treinoId, direction) {
        const ordenados = [...db.treinos].sort((a, b) => a.ordem - b.ordem);
        const index = ordenados.findIndex((t) => t.id === treinoId);
        const alvo = direction === "up" ? index - 1 : index + 1;
        if (index === -1 || alvo < 0 || alvo >= ordenados.length) return;
        await Promise.all([
          supabase.from("treinos").update({ ordem: ordenados[alvo].ordem }).eq("id", ordenados[index].id).throwOnError(),
          supabase.from("treinos").update({ ordem: ordenados[index].ordem }).eq("id", ordenados[alvo].id).throwOnError(),
        ]);
        await refresh();
      },

      async addExercicioATreino(treinoId) {
        if (!userId) return;
        const { data: exercicio, error } = await supabase
          .from("exercicios")
          .insert({ user_id: userId, nome: "" })
          .select()
          .single();
        if (error || !exercicio) return;
        const ordemAtual = db.treinoExercicios.filter((te) => te.treino_id === treinoId).length;
        await supabase
          .from("treino_exercicios")
          .insert({ treino_id: treinoId, exercicio_id: exercicio.id, ordem: ordemAtual, rep_min: 8, rep_max: 12 })
          .throwOnError();
        await refresh();
      },

      async vincularExercicioExistente(treinoId, exercicioId) {
        const ordemAtual = db.treinoExercicios.filter((te) => te.treino_id === treinoId).length;
        await supabase
          .from("treino_exercicios")
          .insert({ treino_id: treinoId, exercicio_id: exercicioId, ordem: ordemAtual, rep_min: 8, rep_max: 12 })
          .throwOnError();
        await refresh();
      },

      async renameExercicio(exercicioId, nome) {
        await supabase.from("exercicios").update({ nome }).eq("id", exercicioId).throwOnError();
        await refresh();
      },

      async updateGrupoMuscular(exercicioId, grupo) {
        await supabase
          .from("exercicios")
          .update({ grupo_muscular: grupo })
          .eq("id", exercicioId)
          .throwOnError();
        await refresh();
      },

      async updatePrescricao(treinoExercicioId, patch) {
        // .eq("id", ...) é o id da linha da ficha, não o exercicio_id: a
        // prescrição é do exercício NAQUELE treino, e o mesmo exercício pode
        // estar em outro com valores diferentes.
        await supabase
          .from("treino_exercicios")
          .update(patch)
          .eq("id", treinoExercicioId)
          .throwOnError();
        await refresh();
      },

      async removeExercicioDoTreino(treinoExercicioId) {
        const alvo = db.treinoExercicios.find((te) => te.id === treinoExercicioId);
        if (!alvo) return;
        await supabase.from("treino_exercicios").delete().eq("id", treinoExercicioId).throwOnError();
        const restantes = db.treinoExercicios
          .filter((te) => te.treino_id === alvo.treino_id && te.id !== treinoExercicioId)
          .sort((a, b) => a.ordem - b.ordem);
        await Promise.all(
          restantes.map((te, i) =>
            te.ordem === i
              ? null
              : supabase.from("treino_exercicios").update({ ordem: i }).eq("id", te.id).throwOnError(),
          ),
        );
        await refresh();
      },

      async excluirExercicioDefinitivamente(exercicioId) {
        await supabase.from("exercicios").delete().eq("id", exercicioId).throwOnError();
        await refresh();
      },

      async reordenarExerciciosDoTreino(treinoExercicioIdsEmOrdem) {
        await Promise.all(
          treinoExercicioIdsEmOrdem.map((id, index) => {
            const atual = db.treinoExercicios.find((te) => te.id === id);
            if (!atual || atual.ordem === index) return null;
            return supabase.from("treino_exercicios").update({ ordem: index }).eq("id", id).throwOnError();
          }),
        );
        await refresh();
      },

      async setTreinoDoDia(diaSemana, treinoId) {
        // Cada dia da semana pertence a no máximo um treino: primeiro tira esse
        // dia de qualquer outro treino que o tivesse, depois atribui ao alvo.
        const outrosComEsseDia = db.treinos.filter(
          (t) => t.id !== treinoId && t.dias_semana.includes(diaSemana),
        );
        await Promise.all(
          outrosComEsseDia.map((t) =>
            supabase
              .from("treinos")
              .update({ dias_semana: t.dias_semana.filter((d) => d !== diaSemana) })
              .eq("id", t.id)
              .throwOnError(),
          ),
        );

        if (treinoId) {
          const alvo = db.treinos.find((t) => t.id === treinoId);
          if (alvo && !alvo.dias_semana.includes(diaSemana)) {
            await supabase
              .from("treinos")
              .update({ dias_semana: [...alvo.dias_semana, diaSemana] })
              .eq("id", treinoId)
              .throwOnError();
          }
        }

        await refresh();
      },

      async updateNome(novoNome) {
        if (!userId) return;
        await supabase.from("profiles").update({ nome: novoNome }).eq("id", userId).throwOnError();
        await refresh();
      },

      async salvarObservacaoExercicio(exercicioId, data, texto) {
        const limpo = texto.trim();
        if (limpo === "") {
          await supabase
            .from("exercicio_observacoes")
            .delete()
            .eq("exercicio_id", exercicioId)
            .eq("data", data)
            .throwOnError();
        } else {
          await supabase
            .from("exercicio_observacoes")
            .upsert(
              { exercicio_id: exercicioId, data, texto: limpo.slice(0, 200) },
              { onConflict: "exercicio_id,data" },
            )
            .throwOnError();
        }
        await refresh();
      },

      async addVariacaoExercicio(exercicioId, nome) {
        const limpo = normalizarNomeVariacao(nome);
        if (limpo === "") return null;
        const { data, error } = await supabase
          .from("exercicio_variacoes")
          .insert({ exercicio_id: exercicioId, nome: limpo })
          .select("id")
          .single();
        if (error) throw error;
        await refresh();
        return data?.id ?? null;
      },

      async renameVariacaoExercicio(variacaoId, nome) {
        const limpo = normalizarNomeVariacao(nome);
        if (limpo === "") return;
        await supabase.from("exercicio_variacoes").update({ nome: limpo }).eq("id", variacaoId).throwOnError();
        await refresh();
      },

      async removeVariacaoExercicio(variacaoId) {
        if (variacaoReferenciada(db.exercicioVariacoesDia, variacaoId)) {
          throw new Error("Essa variação já foi usada num treino. Só dá para renomear.");
        }
        await supabase.from("exercicio_variacoes").delete().eq("id", variacaoId).throwOnError();
        await refresh();
      },

      async setVariacaoDoDia(exercicioId, data, variacaoId) {
        if (variacaoId === null) {
          await supabase
            .from("exercicio_variacao_dia")
            .delete()
            .eq("exercicio_id", exercicioId)
            .eq("data", data)
            .throwOnError();
        } else {
          await supabase
            .from("exercicio_variacao_dia")
            .upsert({ exercicio_id: exercicioId, data, variacao_id: variacaoId }, { onConflict: "exercicio_id,data" })
            .throwOnError();
        }
        await refresh();
      },

      async marcarAvisoLido(avisoId) {
        // Guarda local evita a viagem de rede ao reabrir um aviso já lido; o
        // upsert com ignoreDuplicates cobre a corrida de duas abas/toques
        // simultâneos, que o guarda por si só não pega (primary key é
        // aviso_id + user_id, e um insert duplicado rejeitaria com erro).
        if (!userId || db.avisosLidosIds.includes(avisoId)) return;
        await supabase
          .from("avisos_lidos")
          .upsert({ aviso_id: avisoId, user_id: userId }, { onConflict: "aviso_id,user_id", ignoreDuplicates: true })
          .throwOnError();
        await refresh();
      },

      refresh,
    }),
    [db, loading, userEmail, nome, trialEndsAt, subscriptionStatus, isLegacyFree, userId, refresh, supabase],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error("useAppStore precisa estar dentro de <AppStoreProvider>");
  return ctx;
}
