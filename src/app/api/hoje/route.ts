import { type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { COLUNAS_ACESSO, temAcesso, type PerfilAcesso } from "@/lib/acesso";
import { extrairToken, falha, rotaAtalho, sucesso, ERRO_TOKEN_INVALIDO } from "@/lib/atalho";
import { getTreinoDeHoje } from "@/lib/dashboard";
import { checkRateLimit, clientIp } from "@/lib/ratelimit";
import { getDataLocalISO } from "@/lib/timezone";
import type { Exercicio, ExercicioVariacao, ExercicioVariacaoDia, Serie, Treino, TreinoExercicio } from "@/lib/types";
import { nomeAtalho, ultimaSerieDaClassificacao, variacaoIdDoDia, nomeVariacao } from "@/lib/variacao-exercicio";

type PerfilToken = PerfilAcesso & { id: string };

async function resolvePerfil(
  admin: ReturnType<typeof createAdminClient>,
  token: string | null,
): Promise<PerfilToken | null> {
  if (!token) return null;
  const { data } = await admin
    .from("profiles")
    .select(`id, ${COLUNAS_ACESSO}`)
    .eq("api_token", token)
    .maybeSingle();
  return (data as PerfilToken | null) ?? null;
}

/**
 * GET /api/hoje: retorna o treino de hoje e seus exercícios para o Shortcut
 * do iOS. `token` é o `profiles.api_token` de cada usuário, aceito por header
 * `Authorization: Bearer` (preferido) ou por `?token=` (fallback, ver
 * `extrairToken` em `src/lib/atalho.ts`), resolvido aqui para o user_id
 * porque a rota usa a service role key, que ignora RLS.
 *
 * Responde sempre 200, com erro no corpo. Ver `src/lib/atalho.ts`.
 */
export const GET = rotaAtalho(async (request: NextRequest) => {
  const { success } = await checkRateLimit(`hoje:${clientIp(request)}`);
  if (!success) {
    return falha(429, "Muitas requisições, tente novamente em instantes");
  }

  const token = extrairToken(request);
  const admin = createAdminClient();
  const perfil = await resolvePerfil(admin, token);

  if (!perfil) {
    return falha(401, ERRO_TOKEN_INVALIDO);
  }

  // Esta rota não passa pelo middleware (nem por RLS, por usar a service role
  // key), então o paywall precisa ser checado aqui, senão o atalho continua
  // funcionando depois de a assinatura ser cancelada ou ficar em atraso.
  if (!temAcesso(perfil)) {
    return falha(402, "Assinatura inativa, reative no app");
  }

  // Segunda cota, agora pelo token. A de cima é por IP, e um token compartilhado
  // entre pessoas em redes diferentes ganharia uma cota independente para cada
  // uma. Limitando o token, quem compartilha divide a mesma cota.
  //
  // A cota e a leitura dos treinos saem juntas: uma não depende da outra, e o
  // atalho espera a soma de tudo que roda em fila aqui. O 429 continua sendo
  // decidido antes de qualquer dado sair.
  const userId = perfil.id;
  const [porToken, { data: treinos }] = await Promise.all([
    checkRateLimit(`token:${userId}`),
    admin.from("treinos").select("*").eq("user_id", userId),
  ]);
  if (!porToken.success) {
    return falha(429, "Muitas requisições, tente novamente em instantes");
  }

  if (!treinos || treinos.length === 0) {
    return falha(404, "Nenhum treino configurado");
  }

  const treinoDeHoje = getTreinoDeHoje(treinos as Treino[]);
  if (!treinoDeHoje) {
    return falha(404, "Hoje é dia de descanso");
  }

  const { data: treinoExercicios } = await admin
    .from("treino_exercicios")
    .select("*")
    .eq("treino_id", treinoDeHoje.id)
    .order("ordem");

  const exercicioIds = ((treinoExercicios ?? []) as TreinoExercicio[]).map((te) => te.exercicio_id);

  // As quatro leituras saem juntas, todas pelos ids do treino. Antes as três
  // últimas esperavam a de exercícios, que filtra a posse; agora a posse é
  // aplicada em memória logo abaixo (`doDono`), antes de qualquer uso.
  //
  // .eq("user_id", userId) é o que impede um exercicio_id de outro usuário
  // (colado em treino_exercicios por fora da UI, já que a policy de RLS dessa
  // tabela só valida o treino) de vazar nome e carga aqui: como a rota usa a
  // service role key, é este filtro, não o banco, quem garante a posse.
  const vazio = { data: [], error: null };
  const [{ data: exercicios }, seriesRes, variacoesRes, variacoesDiaRes] = exercicioIds.length
    ? await Promise.all([
        admin.from("exercicios").select("*").in("id", exercicioIds).eq("user_id", userId),
        // Mais recentes primeiro: o PostgREST corta em 1000 linhas, e sem ordem
        // o corte podia deixar de fora justamente a última carga.
        admin.from("series").select("*").in("exercicio_id", exercicioIds).order("data", { ascending: false }),
        admin.from("exercicio_variacoes").select("*").in("exercicio_id", exercicioIds),
        admin.from("exercicio_variacao_dia").select("*").in("exercicio_id", exercicioIds),
      ])
    : [vazio, vazio, vazio, vazio];

  const exercicioIdsDoDono = ((exercicios ?? []) as Exercicio[]).map((e) => e.id);

  // Posse aplicada aos três conjuntos antes de qualquer uso: daqui pra baixo
  // nada que seja de exercício alheio existe mais na memória desta rota.
  const doDono = <T extends { exercicio_id: string }>(linhas: unknown): T[] =>
    ((linhas ?? []) as T[]).filter((l) => exercicioIdsDoDono.includes(l.exercicio_id));
  const series = doDono<Serie>(seriesRes.data);

  if (variacoesRes.error) {
    console.error("[atalho/hoje] exercicio_variacoes", variacoesRes.error);
  }
  if (variacoesDiaRes.error) {
    console.error("[atalho/hoje] exercicio_variacao_dia", variacoesDiaRes.error);
  }

  const variacoes = doDono<ExercicioVariacao>(variacoesRes.data);
  const variacoesDia = doDono<ExercicioVariacaoDia>(variacoesDiaRes.data);

  const hojeStr = getDataLocalISO(new Date());

  const resultado = ((treinoExercicios ?? []) as TreinoExercicio[])
    .filter((te) => exercicioIdsDoDono.includes(te.exercicio_id))
    .map((te) => {
      const exercicio = ((exercicios ?? []) as Exercicio[]).find((e) => e.id === te.exercicio_id);
      const varId = variacaoIdDoDia((variacoesDia ?? []) as ExercicioVariacaoDia[], te.exercicio_id, hojeStr);
      const varNome = nomeVariacao((variacoes ?? []) as ExercicioVariacao[], varId);
      const ultima = ultimaSerieDaClassificacao(
        (series ?? []) as Serie[],
        (variacoesDia ?? []) as ExercicioVariacaoDia[],
        te.exercicio_id,
        varId,
      );
      return {
        id: te.exercicio_id,
        nome: nomeAtalho(exercicio?.nome ?? "", varNome),
        num_series: te.num_series,
        rep_min: te.rep_min,
        rep_max: te.rep_max,
        ultima_carga: ultima?.carga ?? 0,
        variacao: varNome,
        // Chave OMITIDA quando não há descanso, em vez de `null`. O atalho
        // ramifica em "tem algum valor", e o precedente do §7 (o campo
        // `error`) é de chave ausente: `sucesso()` monta { ok: true, ...data }
        // e nunca emite `error` no sucesso. Um `null` de JSON pode chegar ao
        // Atalhos como valor não-vazio e disparar um timer inválido em quem
        // escolheu "Nenhum".
        ...(te.descanso_segundos != null ? { descanso_segundos: te.descanso_segundos } : {}),
      };
    });

  return sucesso({ treino_nome: treinoDeHoje.nome, exercicios: resultado });
});
