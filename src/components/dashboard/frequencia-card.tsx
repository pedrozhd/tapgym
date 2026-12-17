import { SoftCard } from "@/components/ui/soft-card";
import { TypographyEyebrow, TypographyMuted } from "@/components/ui/typography";
import type { SemanaFrequencia } from "@/lib/dashboard";
import { cn } from "@/lib/utils";

interface Props {
  semanas: SemanaFrequencia[];
  totalTreinos: number;
  /** Semanas seguidas com a meta batida. */
  sequencia: number;
}

/** Constância: um quadrado por semana, do mais antigo (esquerda) pro atual. */
export function FrequenciaCard({ semanas, totalTreinos, sequencia }: Props) {
  const completas = semanas.filter((s) => s.nivel === 2).length;

  return (
    <SoftCard className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <TypographyEyebrow>FREQUÊNCIA</TypographyEyebrow>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {totalTreinos} {totalTreinos === 1 ? "treino" : "treinos"}
          </p>
        </div>
        <div className="text-right">
          <TypographyEyebrow>SEQUÊNCIA</TypographyEyebrow>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {sequencia} {sequencia === 1 ? "semana" : "semanas"}
          </p>
        </div>
      </div>

      {/* Os quadrados são um desenho só: o leitor de tela recebe o resumo. */}
      <div
        role="img"
        aria-label={`${completas} de ${semanas.length} semanas com a meta de treinos batida`}
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${semanas.length}, minmax(0, 1fr))` }}
      >
        {semanas.map((s) => (
          <span
            key={s.inicio}
            className={cn(
              "aspect-square rounded-md",
              s.nivel === 2 ? "bg-primary" : s.nivel === 1 ? "bg-foreground/30" : "bg-secondary",
            )}
          />
        ))}
      </div>

      <TypographyMuted>
        Treinos das últimas {semanas.length} semanas, um quadrado por semana. Branco é semana com todos os treinos da
        sua agenda, cinza é semana incompleta. A sequência conta as semanas brancas seguidas.
      </TypographyMuted>
    </SoftCard>
  );
}
