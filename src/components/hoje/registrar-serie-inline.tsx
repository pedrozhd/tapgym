"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, Pencil } from "lucide-react";
import { SeriesDots } from "@/components/hoje/series-dots";
import { CargaCard } from "@/components/registro/carga-card";
import { QualidadeIcon } from "@/components/registro/qualidade-icon";
import { QualidadePicker } from "@/components/registro/qualidade-picker";
import { RepsCard } from "@/components/registro/reps-card";
import { Button } from "@/components/ui/button";
import { SoftCard } from "@/components/ui/soft-card";
import { TypographyH4, TypographyMuted } from "@/components/ui/typography";
import { formatCarga, shouldSugerirProgressao } from "@/lib/dashboard";
import type { Qualidade, Serie } from "@/lib/types";

interface Props {
  exercicioId: string;
  nome: string;
  numSeries: number;
  repMin: number;
  repMax: number;
  /** Última série da mesma variação de hoje, de qualquer dia. */
  ultima: Serie | null;
  /** Séries de hoje deste exercício, da mais antiga pra mais nova. */
  seriesDeHoje: Serie[];
  /** Lança se não deu pra salvar; quem chama mostra o toast. */
  onSalvar: (carga: number, reps: number, qualidade: Qualidade) => Promise<void>;
  onEditarSerie: (serie: Serie) => void;
  /** Contagem do descanso em andamento, logo acima do botão de salvar. */
  descanso?: ReactNode;
}

/**
 * O exercício aberto na tela Hoje: registra a série ali mesmo, sem trocar de
 * aba. Quem usa passa `key={exercicioId}`, então trocar de exercício remonta e
 * zera carga, reps e qualidade, sem precisar sincronizar estado à mão.
 */
export function RegistrarSerieInline({
  exercicioId,
  nome,
  numSeries,
  repMin,
  repMax,
  ultima,
  seriesDeHoje,
  onSalvar,
  onEditarSerie,
  descanso,
}: Props) {
  const [carga, setCarga] = useState(ultima ? ultima.carga : 0);
  const [reps, setReps] = useState(0);
  const [qualidade, setQualidade] = useState<Qualidade | null>(null);
  // Bloqueia o segundo toque: salvar é assíncrono e, em rede ruim, dois toques
  // gravavam duas séries iguais.
  const [salvando, setSalvando] = useState(false);

  const faltando = [
    carga <= 0 ? "a carga" : null,
    reps <= 0 ? "as repetições" : null,
    qualidade === null ? "a qualidade" : null,
  ].filter((item): item is string => item !== null);
  const podeSalvar = !salvando && faltando.length === 0;
  const sugereProgressao = shouldSugerirProgressao(reps, repMax, qualidade);

  async function salvar() {
    if (!podeSalvar || !qualidade) return;
    setSalvando(true);
    try {
      await onSalvar(carga, reps, qualidade);
      setReps(0);
    } catch {
      // O toast de erro é de quem chama; os campos ficam como estavam.
    } finally {
      setSalvando(false);
    }
  }

  return (
    <SoftCard className="flex flex-col gap-3 p-4 duration-200 animate-in fade-in slide-in-from-top-1">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <TypographyH4 className="truncate leading-tight">{nome}</TypographyH4>
          <TypographyMuted className="mt-0.5 flex items-center gap-1.5">
            {ultima ? (
              <>
                Última: {formatCarga(ultima.carga)} kg × {ultima.reps}
                <QualidadeIcon qualidade={ultima.qualidade} />
              </>
            ) : (
              "Sem registros ainda"
            )}
          </TypographyMuted>
        </div>
        <SeriesDots feitas={seriesDeHoje.length} total={numSeries} className="mt-1.5" />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <CargaCard carga={carga} onChange={setCarga} />
        <RepsCard reps={reps} repMin={repMin} repMax={repMax} onChange={setReps} />
      </div>

      <QualidadePicker qualidade={qualidade} onChange={setQualidade} compacto />

      {sugereProgressao && (
        <p className="rounded-2xl bg-secondary px-4 py-3 text-[13px] font-medium text-foreground">
          Bateu o topo da faixa com boa qualidade. Na próxima sessão, suba a carga.
        </p>
      )}

      {seriesDeHoje.length > 0 && (
        // A pílula inteira é o alvo de toque e abre a edição (que também
        // apaga). As bolinhas lá em cima são só indicador, pequenas demais
        // pra servir de botão.
        <div className="flex flex-wrap items-center gap-2">
          {seriesDeHoje.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onEditarSerie(s)}
              aria-label={`Editar série ${i + 1}: ${formatCarga(s.carga)} kg por ${s.reps} repetições`}
              className="flex min-h-11 items-center gap-1.5 rounded-full bg-secondary px-3.5 text-xs text-muted-foreground active:opacity-70"
            >
              {i + 1}ª: {formatCarga(s.carga)} kg × {s.reps}
              <QualidadeIcon qualidade={s.qualidade} size={12} />
              <Pencil size={12} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {descanso}

      <Button onClick={salvar} disabled={!podeSalvar} className="h-[52px] w-full text-[15px] font-bold">
        {salvando ? "Salvando..." : `Salvar série ${seriesDeHoje.length + 1}`}
      </Button>
      {/* Botão desabilitado sem motivo visível fazia a pessoa adivinhar o que
          faltava. */}
      {faltando.length > 0 && !salvando && (
        <TypographyMuted className="text-center">Falta informar {faltando.join(" e ")}.</TypographyMuted>
      )}

      <Link
        href={`/exercicio/${exercicioId}`}
        className="flex min-h-11 items-center justify-center gap-1 text-[13px] font-semibold text-muted-foreground active:opacity-70"
      >
        Ver histórico do exercício
        <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </SoftCard>
  );
}
