import { SoftCard } from "@/components/ui/soft-card";
import { TypographyEyebrow, TypographyMuted } from "@/components/ui/typography";
import { LABEL_GRUPO_MUSCULAR } from "@/lib/grupos-musculares";
import type { VolumeGrupoSemana } from "@/lib/types";

interface Props {
  volumes: VolumeGrupoSemana[];
  exerciciosSemGrupo: number;
}

// Faixa de referência semanal por grupamento. 10 a 20 séries é a régua mais
// citada pra hipertrofia: serve de orientação geral, não de prescrição, e é
// por isso que o card escreve a faixa em vez de esconder o critério.
const FAIXA_MIN = 10;
const FAIXA_MAX = 20;
/** Fim da trilha: folga depois da faixa pra "acima" ainda caber na barra. */
const ESCALA_MIN = 25;
/** Cascata na entrada das barras (ms por linha). */
const ATRASO_POR_LINHA = 40;

function situacao(series: number): { texto: string; naFaixa: boolean } {
  if (series < FAIXA_MIN) {
    const falta = FAIXA_MIN - series;
    return { texto: falta === 1 ? "falta 1" : `faltam ${falta}`, naFaixa: false };
  }
  if (series > FAIXA_MAX) return { texto: "acima da faixa", naFaixa: false };
  return { texto: "na faixa", naFaixa: true };
}

export function VolumeSeriesPorGrupoCard({ volumes, exerciciosSemGrupo }: Props) {
  const totalSeries = volumes.reduce((soma, item) => soma + item.series, 0);
  const escala = volumes.reduce((maior, item) => Math.max(maior, item.series), ESCALA_MIN);

  return (
    <SoftCard className="flex flex-col gap-3.5 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <TypographyEyebrow>Volume semanal</TypographyEyebrow>
          <p className="mt-1 text-lg font-bold leading-none">Séries por grupamento</p>
        </div>
        {totalSeries > 0 && (
          <p className="shrink-0 text-2xl leading-none font-bold tabular-nums">
            {totalSeries}
            <span className="ml-1 align-baseline text-[11px] font-bold uppercase text-muted-foreground">
              séries
            </span>
          </p>
        )}
      </div>

      {volumes.length === 0 ? (
        <TypographyMuted className="py-3 text-center">
          Nenhuma série com grupamento esta semana.
        </TypographyMuted>
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {volumes.map((item, index) => {
              const { texto, naFaixa } = situacao(item.series);
              return (
                <li key={item.grupo} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-[15px]">
                    <span className="min-w-0 truncate font-medium">{LABEL_GRUPO_MUSCULAR[item.grupo]}</span>
                    <span className="shrink-0 tabular-nums">
                      <span className="font-bold">{item.series}</span>
                      <span className={naFaixa ? "font-bold" : "text-muted-foreground"}> · {texto}</span>
                    </span>
                  </div>
                  {/* Decoração: número e situação já estão escritos ao lado do
                      rótulo, que é o que o leitor de tela lê. */}
                  <div aria-hidden className="relative h-2 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="absolute inset-y-0 bg-foreground/15"
                      style={{
                        left: `${(FAIXA_MIN / escala) * 100}%`,
                        width: `${((FAIXA_MAX - FAIXA_MIN) / escala) * 100}%`,
                      }}
                    />
                    <div
                      className="rg-bar-grow absolute inset-y-0 left-0 rounded-full bg-primary"
                      style={{
                        animationDelay: `${index * ATRASO_POR_LINHA}ms`,
                        width: `${(item.series / escala) * 100}%`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <TypographyMuted>
            Faixa cinza: {FAIXA_MIN} a {FAIXA_MAX} séries por semana, referência geral para ganho de massa.
          </TypographyMuted>
        </>
      )}

      {exerciciosSemGrupo > 0 && (
        <TypographyMuted className="border-t border-border pt-2.5">
          {exerciciosSemGrupo === 1
            ? "1 exercício sem grupamento"
            : `${exerciciosSemGrupo} exercícios sem grupamento`}
        </TypographyMuted>
      )}
    </SoftCard>
  );
}
