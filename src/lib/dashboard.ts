import { APP_TIMEZONE, getDataLocalISO, getDiaSemanaNoFuso } from "@/lib/timezone";
import { GRUPOS_MUSCULARES } from "@/lib/grupos-musculares";
import type {
  Exercicio,
  GrupoMuscular,
  Qualidade,
  Serie,
  Tendencia,
  Treino,
  TreinoExercicio,
  VolumeGrupoSemana,
  VolumeSemana,
} from "@/lib/types";

/**
 * Pure functions computing the Dashboard view model from the four core
 * tables. They take plain arrays so the same logic works whether the arrays
 * come from Supabase queries or from anywhere else.
 */

/**
 * Exibição de carga em todo o app: "." como separador decimal (não ",") e só
 * as casas que a carga de fato tem, `numeric(6,2)` no banco permite 2, mas
 * String() de um float já descarta zero à direita (17.50 -> "17.5").
 */
export function formatCarga(carga: number): string {
  return (Math.round(carga * 100) / 100).toString();
}

/**
 * Inverso de `formatCarga`: texto digitado -> número. Aceita "," como
 * separador porque é o que o teclado numérico do iPhone digita, vale só
 * para carga; reps é sempre inteiro, sem essa ambiguidade.
 */
export function parseCarga(texto: string): number {
  const parsed = parseFloat(texto.replace(",", "."));
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function getUltimaSerie(seriesDoExercicio: Serie[]): Serie | null {
  if (seriesDoExercicio.length === 0) return null;
  return [...seriesDoExercicio].sort((a, b) => b.data.localeCompare(a.data))[0];
}

/**
 * Agrupa séries por dia de treino (sessão) e reduz cada dia à sua melhor
 * série (maior carga, empate por mais reps), várias séries do mesmo
 * exercício num mesmo dia (o caso comum: 3 séries numa sessão só) viram um
 * único ponto por sessão. Ordenado do mais antigo pro mais recente.
 */
function melhorSeriePorSessao(seriesDoExercicio: Serie[]): Serie[] {
  const seriesPorDia = new Map<string, Serie[]>();
  for (const s of seriesDoExercicio) {
    const dia = getDataLocalISO(new Date(s.data), APP_TIMEZONE);
    const doDia = seriesPorDia.get(dia);
    if (doDia) doDia.push(s);
    else seriesPorDia.set(dia, [s]);
  }

  return [...seriesPorDia.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, doDia]) => [...doDia].sort((a, b) => b.carga - a.carga || b.reps - a.reps)[0]);
}

/**
 * "subiu" needs an increase vs the previous session. Absent that, we only
 * call it "estagnado" once carga has failed to move for 3 sessions running,
 * otherwise a single flat session would look identical to a real plateau.
 */
export function getTendencia(seriesDoExercicio: Serie[]): Tendencia | null {
  const sessoes = melhorSeriePorSessao(seriesDoExercicio);

  if (sessoes.length < 2) return null;

  const ultima = sessoes[sessoes.length - 1];
  const anterior = sessoes[sessoes.length - 2];
  const progrediu =
    ultima.carga > anterior.carga || (ultima.carga === anterior.carga && ultima.reps > anterior.reps);
  if (progrediu) return "subiu";

  const ultimasTres = sessoes.slice(-3);
  const plato = ultimasTres.length === 3 && ultimasTres.every((s) => s.carga <= anterior.carga);
  return plato ? "estagnado" : "manteve";
}

/**
 * O treino de hoje é o que estiver agendado para o dia da semana atual, null
 * se for descanso. "Hoje" é sempre calculado no fuso do app (ver
 * lib/timezone.ts), nunca no fuso do runtime que executa o código, na
 * Vercel isso é UTC, o que faria o dia virar 3h mais cedo que em São Paulo.
 */
export function getTreinoDeHoje(treinos: Treino[], data: Date = new Date()): Treino | null {
  const diaSemana = getDiaSemanaNoFuso(data, APP_TIMEZONE);
  return treinos.find((t) => t.dias_semana.includes(diaSemana)) ?? null;
}

/**
 * Segunda-feira (YYYY-MM-DD) da semana a que `iso` pertence, no fuso do app.
 * Resolve a data civil correta via Intl (que já cobre horário de verão etc.)
 * e só então faz a aritmética de calendário, em UTC "puro", só como
 * calculadora de datas, sem nenhum deslocamento manual de fuso.
 */
function inicioDaSemana(iso: string): string {
  const dataLocal = getDataLocalISO(new Date(iso), APP_TIMEZONE);
  const [ano, mes, dia] = dataLocal.split("-").map(Number);
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  const diaSemana = (d.getUTCDay() + 6) % 7; // segunda-feira como início da semana
  d.setUTCDate(d.getUTCDate() - diaSemana);
  return d.toISOString().slice(0, 10);
}

export function getVolumeSemanal(series: Serie[], semanas = 8): VolumeSemana[] {
  const porSemana = new Map<string, number>();
  for (const s of series) {
    const chave = inicioDaSemana(s.data);
    porSemana.set(chave, (porSemana.get(chave) ?? 0) + s.carga * s.reps);
  }
  return [...porSemana.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-semanas)
    .map(([semana, volume]) => ({ semana, volume: Math.round(volume) }));
}

/**
 * Séries registradas na semana civil atual (seg–dom, fuso do app), agrupadas
 * pelo grupamento principal do exercício. Exercícios sem grupo não entram
 * em `volumes`; entram em `exerciciosSemGrupo` (IDs distintos com série na
 * semana e grupo null).
 */
export function getVolumeSeriesPorGrupo(
  series: Serie[],
  exercicios: Exercicio[],
  data: Date = new Date(),
): { volumes: VolumeGrupoSemana[]; exerciciosSemGrupo: number } {
  const semanaAtual = inicioDaSemana(getDataLocalISO(data, APP_TIMEZONE));
  const grupoPorExercicio = new Map(exercicios.map((e) => [e.id, e.grupo_muscular] as const));

  const contagem = new Map<GrupoMuscular, number>();
  const semGrupo = new Set<string>();

  for (const s of series) {
    if (inicioDaSemana(s.data) !== semanaAtual) continue;
    const grupo = grupoPorExercicio.get(s.exercicio_id) ?? null;
    if (!grupo) {
      semGrupo.add(s.exercicio_id);
      continue;
    }
    contagem.set(grupo, (contagem.get(grupo) ?? 0) + 1);
  }

  const ordemCatalogo = new Map(GRUPOS_MUSCULARES.map((g, i) => [g, i]));
  const volumes = [...contagem.entries()]
    .map(([grupo, seriesCount]) => ({ grupo, series: seriesCount }))
    .sort(
      (a, b) =>
        b.series - a.series ||
        (ordemCatalogo.get(a.grupo) ?? 0) - (ordemCatalogo.get(b.grupo) ?? 0),
    );

  return { volumes, exerciciosSemGrupo: semGrupo.size };
}

/** Só sugere progressão de carga se as repetições alcançaram o topo da faixa com boa qualidade. */
export function shouldSugerirProgressao(reps: number, repMax: number, qualidade: Qualidade | null): boolean {
  return reps >= repMax && qualidade === "boa";
}

export interface SemanaFrequencia {
  /** Segunda-feira da semana (YYYY-MM-DD). */
  inicio: string;
  /** Dias distintos com pelo menos uma série registrada. */
  dias: number;
  /** 0 = sem treino, 1 = treinou mas abaixo da meta, 2 = bateu a meta da semana. */
  nivel: 0 | 1 | 2;
}

/**
 * Constância das últimas `semanas` semanas, da mais antiga pra atual. A meta
 * de cada semana é o número de dias agendados na ficha de HOJE: o app não
 * guarda o histórico da agenda, então uma semana antiga é medida pela régua
 * atual. Sem nenhum dia agendado, um treino na semana já conta como meta.
 */
export function getFrequenciaSemanal(
  series: Serie[],
  treinos: Treino[],
  data: Date = new Date(),
  semanas = 12,
): { semanas: SemanaFrequencia[]; totalTreinos: number; sequencia: number } {
  const meta = Math.max(1, new Set(treinos.flatMap((t) => t.dias_semana)).size);

  const diasPorSemana = new Map<string, Set<string>>();
  for (const s of series) {
    const dia = getDataLocalISO(new Date(s.data), APP_TIMEZONE);
    const semana = inicioDaSemana(s.data);
    const dias = diasPorSemana.get(semana);
    if (dias) dias.add(dia);
    else diasPorSemana.set(semana, new Set([dia]));
  }

  const [ano, mes, dia] = inicioDaSemana(data.toISOString()).split("-").map(Number);
  const resultado: SemanaFrequencia[] = [];
  for (let i = semanas - 1; i >= 0; i--) {
    const inicio = new Date(Date.UTC(ano, mes - 1, dia - i * 7)).toISOString().slice(0, 10);
    const dias = diasPorSemana.get(inicio)?.size ?? 0;
    resultado.push({ inicio, dias, nivel: dias >= meta ? 2 : dias > 0 ? 1 : 0 });
  }

  // Semanas seguidas com a meta batida, da atual pra trás. A semana atual
  // ainda em andamento não quebra a sequência, só não soma.
  let sequencia = 0;
  for (let i = 0; ; i++) {
    const inicio = new Date(Date.UTC(ano, mes - 1, dia - i * 7)).toISOString().slice(0, 10);
    if ((diasPorSemana.get(inicio)?.size ?? 0) >= meta) sequencia++;
    else if (i > 0) break;
  }

  return { semanas: resultado, totalTreinos: resultado.reduce((soma, s) => soma + s.dias, 0), sequencia };
}

/** Força máxima estimada (1RM) pela fórmula de Epley. Com 1 repetição é a própria carga. */
export function estimar1RM(carga: number, reps: number): number {
  return reps <= 1 ? carga : carga * (1 + reps / 30);
}

export interface ForcaEstimada {
  /** Melhor estimativa da sessão mais recente. */
  atual: number;
  /** Melhor estimativa da sessão anterior; null se só há uma. */
  anterior: number | null;
  /** Maior estimativa de todas as sessões. */
  melhor: number;
}

/** 1RM estimado por sessão (dia), pela série que rende a maior estimativa. */
export function getForcaEstimada(seriesDoExercicio: Serie[]): ForcaEstimada | null {
  const porDia = new Map<string, number>();
  for (const s of seriesDoExercicio) {
    if (s.carga <= 0 || s.reps <= 0) continue;
    const dia = getDataLocalISO(new Date(s.data), APP_TIMEZONE);
    porDia.set(dia, Math.max(porDia.get(dia) ?? 0, estimar1RM(s.carga, s.reps)));
  }
  const sessoes = [...porDia.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([, valor]) => valor);
  if (sessoes.length === 0) return null;
  return {
    atual: sessoes[sessoes.length - 1],
    anterior: sessoes.length > 1 ? sessoes[sessoes.length - 2] : null,
    melhor: Math.max(...sessoes),
  };
}

export interface ResumoDoTreino {
  /** Séries registradas hoje nos exercícios do treino. */
  series: number;
  /** Soma de carga × repetições de hoje. */
  volume: number;
  /** Mesma soma na sessão anterior de cada exercício; null se nenhum tem histórico. */
  volumeAnterior: number | null;
  /** Nomes dos exercícios cuja maior carga de hoje superou todas as anteriores. */
  recordes: string[];
}

/**
 * Fechamento do treino de hoje. A comparação é exercício a exercício, cada um
 * contra o próprio dia anterior, e não contra "o último dia de treino": um
 * exercício repetido em outro treino da semana distorceria a conta.
 */
export function getResumoDoTreino(
  exercicioIds: string[],
  exercicios: Exercicio[],
  series: Serie[],
  hojeISO: string,
): ResumoDoTreino {
  const resumo: ResumoDoTreino = { series: 0, volume: 0, volumeAnterior: null, recordes: [] };

  for (const id of exercicioIds) {
    const comDia = series
      .filter((s) => s.exercicio_id === id)
      .map((s) => ({ s, dia: getDataLocalISO(new Date(s.data), APP_TIMEZONE) }));
    const hoje = comDia.filter((x) => x.dia === hojeISO);
    const antes = comDia.filter((x) => x.dia < hojeISO);
    const volume = (linhas: typeof comDia) => linhas.reduce((soma, x) => soma + x.s.carga * x.s.reps, 0);

    resumo.series += hoje.length;
    resumo.volume += volume(hoje);

    if (antes.length === 0) continue;
    const ultimoDia = antes.reduce((maior, x) => (x.dia > maior ? x.dia : maior), "");
    resumo.volumeAnterior = (resumo.volumeAnterior ?? 0) + volume(antes.filter((x) => x.dia === ultimoDia));

    const maiorAntes = Math.max(...antes.map((x) => x.s.carga));
    if (hoje.some((x) => x.s.carga > maiorAntes)) {
      resumo.recordes.push(exercicios.find((e) => e.id === id)?.nome ?? "Exercício");
    }
  }

  return resumo;
}

export interface RecordeRecente {
  exercicioId: string;
  nome: string;
  carga: number;
  reps: number;
  /** ISO da série que bateu o recorde. */
  data: string;
}

/**
 * Recordes de carga mais recentes: por exercício, a última sessão cuja melhor
 * carga superou todas as anteriores. A primeira sessão não conta (seria
 * recorde por falta de concorrência). Mais recente primeiro.
 */
export function getRecordesRecentes(exercicios: Exercicio[], series: Serie[], limite = 3): RecordeRecente[] {
  const recordes: RecordeRecente[] = [];

  for (const exercicio of exercicios) {
    const sessoes = melhorSeriePorSessao(series.filter((s) => s.exercicio_id === exercicio.id));
    let maior = sessoes[0]?.carga ?? 0;
    let ultimo: Serie | null = null;
    for (const sessao of sessoes.slice(1)) {
      if (sessao.carga > maior) {
        maior = sessao.carga;
        ultimo = sessao;
      }
    }
    if (ultimo) {
      recordes.push({
        exercicioId: exercicio.id,
        nome: exercicio.nome,
        carga: ultimo.carga,
        reps: ultimo.reps,
        data: ultimo.data,
      });
    }
  }

  return recordes.sort((x, y) => y.data.localeCompare(x.data)).slice(0, limite);
}

const HISTORICO_EM_FOCO_MAX_SESSOES = 8;

/** Quantas séries de `seriesDoExercicio` caem no dia civil `hojeISO` (fuso do app). */
function contarSeriesNoDia(seriesDoExercicio: Serie[], hojeISO: string): number {
  return seriesDoExercicio.filter((s) => getDataLocalISO(new Date(s.data), APP_TIMEZONE) === hojeISO).length;
}

export interface ExercicioEmFoco {
  exercicioId: string;
  nome: string;
  /** Última carga conhecida (de hoje, se já houver série registrada, senão histórica). */
  cargaAtual: number | null;
  seriesHoje: number;
  numSeries: number;
  /** Até 8 sessões mais recentes, mais antiga primeiro. */
  historico: { data: string; carga: number }[];
}

/**
 * O primeiro exercício do treino de hoje (na ordem configurada) que ainda não
 * bateu sua meta de séries hoje. `null` quando todos já bateram, quem chama
 * distingue esse caso de "sem treino hoje" pelo próprio `dashboard.treino`.
 */
function getExercicioEmFoco(
  exerciciosDoTreino: TreinoExercicio[],
  exercicios: Exercicio[],
  series: Serie[],
  hojeISO: string,
): ExercicioEmFoco | null {
  for (const te of exerciciosDoTreino) {
    const seriesDoExercicio = series.filter((s) => s.exercicio_id === te.exercicio_id);
    const seriesHoje = contarSeriesNoDia(seriesDoExercicio, hojeISO);
    if (seriesHoje >= te.num_series) continue;

    const exercicio = exercicios.find((e) => e.id === te.exercicio_id);
    const sessoes = melhorSeriePorSessao(seriesDoExercicio);
    return {
      exercicioId: te.exercicio_id,
      nome: exercicio?.nome ?? "Exercício",
      cargaAtual: getUltimaSerie(seriesDoExercicio)?.carga ?? null,
      seriesHoje,
      numSeries: te.num_series,
      historico: sessoes.slice(-HISTORICO_EM_FOCO_MAX_SESSOES).map((s) => ({ data: s.data, carga: s.carga })),
    };
  }
  return null;
}

export interface ResumoExercicio {
  nome: string;
  ultimaSerieLabel: string;
  tendencia: Tendencia | null;
}

export function getResumoExercicio(nome: string, seriesDoExercicio: Serie[]): ResumoExercicio {
  const ultima = getUltimaSerie(seriesDoExercicio);
  return {
    nome,
    ultimaSerieLabel: ultima ? `${formatCarga(ultima.carga)} kg × ${ultima.reps}` : "Sem registros",
    tendencia: getTendencia(seriesDoExercicio),
  };
}

export interface DashboardExercicioVM extends ResumoExercicio {
  treinoExercicioId: string;
  exercicioId: string;
}

/** Séries do treino de hoje já registradas contra as planejadas. */
export interface ProgressoDoDia {
  feitas: number;
  total: number;
}

export interface DashboardVM {
  treino: { id: string; nome: string; totalExercicios: number } | null;
  exercicios: DashboardExercicioVM[];
  progressoHoje: ProgressoDoDia;
  volumeSemanal: VolumeSemana[];
  volumeSeriesPorGrupo: VolumeGrupoSemana[];
  exerciciosSemGrupo: number;
  exercicioEmFoco: ExercicioEmFoco | null;
}

export function getDashboardData(
  treinos: Treino[],
  treinoExercicios: TreinoExercicio[],
  exercicios: Exercicio[],
  series: Serie[],
  data: Date = new Date(),
): DashboardVM {
  const treinoDeHoje = getTreinoDeHoje(treinos, data);
  const { volumes: volumeSeriesPorGrupo, exerciciosSemGrupo } = getVolumeSeriesPorGrupo(
    series,
    exercicios,
    data,
  );
  if (!treinoDeHoje) {
    return {
      treino: null,
      exercicios: [],
      progressoHoje: { feitas: 0, total: 0 },
      volumeSemanal: getVolumeSemanal(series),
      volumeSeriesPorGrupo,
      exerciciosSemGrupo,
      exercicioEmFoco: null,
    };
  }

  const exerciciosDoTreino = treinoExercicios
    .filter((te) => te.treino_id === treinoDeHoje.id)
    .sort((a, b) => a.ordem - b.ordem);

  const hojeISO = getDataLocalISO(data, APP_TIMEZONE);

  const exerciciosVM: DashboardExercicioVM[] = exerciciosDoTreino.map((te) => {
    const exercicio = exercicios.find((e) => e.id === te.exercicio_id);
    const seriesDoExercicio = series.filter((s) => s.exercicio_id === te.exercicio_id);
    return {
      treinoExercicioId: te.id,
      exercicioId: te.exercicio_id,
      ...getResumoExercicio(exercicio?.nome ?? "Exercício", seriesDoExercicio),
    };
  });

  // Conta por exercício com teto na meta dele: quem faz 5 séries num exercício
  // de 3 não "adianta" o progresso do treino, senão a barra passaria de 100%
  // com metade do treino ainda intocada.
  const progressoHoje = exerciciosDoTreino.reduce<ProgressoDoDia>(
    (acc, te) => {
      const seriesDoExercicio = series.filter((s) => s.exercicio_id === te.exercicio_id);
      const feitasNoExercicio = Math.min(contarSeriesNoDia(seriesDoExercicio, hojeISO), te.num_series);
      return { feitas: acc.feitas + feitasNoExercicio, total: acc.total + te.num_series };
    },
    { feitas: 0, total: 0 },
  );

  return {
    treino: {
      id: treinoDeHoje.id,
      nome: treinoDeHoje.nome,
      totalExercicios: exerciciosVM.length,
    },
    exercicios: exerciciosVM,
    progressoHoje,
    volumeSemanal: getVolumeSemanal(series),
    volumeSeriesPorGrupo,
    exerciciosSemGrupo,
    exercicioEmFoco: getExercicioEmFoco(exerciciosDoTreino, exercicios, series, hojeISO),
  };
}
