"use client";

import { Button } from "@/components/ui/button";
import { SoftCard } from "@/components/ui/soft-card";
import { TypographyEyebrow, TypographyH4, TypographyMuted } from "@/components/ui/typography";
import type { ResumoDoTreino } from "@/lib/dashboard";

interface Props {
  treinoNome: string;
  resumo: ResumoDoTreino;
}

const kg = (valor: number) => `${Math.round(valor).toLocaleString("pt-BR")} kg`;

/** Fechamento do treino do dia: aparece quando todas as séries planejadas foram feitas. */
export function ResumoTreinoCard({ treinoNome, resumo }: Props) {
  const { series, volume, volumeAnterior, recordes } = resumo;
  const variacao = volumeAnterior ? Math.round((volume / volumeAnterior - 1) * 100) : null;
  const comparacao =
    variacao === null
      ? "Primeira vez que você registra esses exercícios."
      : variacao === 0
        ? "Mesmo volume da última vez."
        : `${variacao > 0 ? "+" : ""}${variacao}% de volume em relação à última vez.`;

  async function compartilhar() {
    const texto = [
      `Treino ${treinoNome} concluído: ${series} séries e ${kg(volume)} de volume.`,
      recordes.length > 0 ? `Recorde de carga em ${recordes.join(", ")}.` : null,
    ]
      .filter(Boolean)
      .join(" ");
    try {
      await navigator.share({ text: texto, url: "https://www.tapgym.com.br" });
    } catch {
      // Fechar a folha de compartilhar sem escolher nada cai aqui; não é erro.
    }
  }

  return (
    <SoftCard className="flex flex-col gap-4 p-5">
      <TypographyH4 className="text-center">Treino de hoje concluído 💪</TypographyH4>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-secondary px-4 py-3">
          <TypographyEyebrow>SÉRIES</TypographyEyebrow>
          <p className="mt-1 text-2xl font-bold tabular-nums">{series}</p>
        </div>
        <div className="rounded-2xl bg-secondary px-4 py-3">
          <TypographyEyebrow>VOLUME</TypographyEyebrow>
          <p className="mt-1 text-2xl font-bold tabular-nums">{kg(volume)}</p>
        </div>
      </div>

      <div className="flex flex-col gap-1 text-center">
        <TypographyMuted>{comparacao}</TypographyMuted>
        {recordes.length > 0 && (
          <p className="text-[13px] font-semibold">Recorde de carga em {recordes.join(", ")}.</p>
        )}
        <TypographyMuted>Toque num exercício se quiser registrar mais.</TypographyMuted>
      </div>

      {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
        <Button variant="secondary" onClick={compartilhar} className="h-11 w-full">
          Compartilhar
        </Button>
      )}
    </SoftCard>
  );
}
