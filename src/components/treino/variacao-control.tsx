"use client";

import { useState } from "react";
import { MoreHorizontal, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { VariacaoNomeDialog } from "@/components/treino/variacao-nome-dialog";
import type { ExercicioVariacao, ExercicioVariacaoDia } from "@/lib/types";
import { variacaoReferenciada } from "@/lib/variacao-exercicio";

interface VariacaoControlProps {
  nomeExercicio: string;
  variacoes: ExercicioVariacao[];
  variacoesDia: ExercicioVariacaoDia[];
  /** Variação gravada para hoje; o atalho lê isto. `null` = Padrão. */
  variacaoHojeId: string | null;
  onEscolherVariacaoHoje: (variacaoId: string | null) => Promise<void>;
  onAddVariacao: (nome: string) => Promise<void>;
  onRenameVariacao: (variacaoId: string, nome: string) => Promise<void>;
  onRemoveVariacao: (variacaoId: string) => Promise<void>;
}

/**
 * Variação do dia na row de Meu Treino: um badge que abre a folha.
 *
 * Antes isto era uma lista de rows de 44px dentro do card — Padrão, cada
 * variação, e "+ Adicionar variação" — que com três variações passava de
 * 240px e era o maior bloco do exercício.
 *
 * **O badge é a porta única; não existe botão de gerenciar.** A folha faz as
 * quatro coisas que a lista fazia: escolher a de hoje, renomear, apagar e
 * criar. Pôr "Gerenciar…" como última opção de um `<select>` foi descartado:
 * esconde a gestão atrás de um controle rotulado com o valor atual, precisa de
 * uma opção que é ação e não valor, e quebra no exercício sem variação
 * nenhuma, onde o seletor ficaria sem escolha.
 *
 * Por isso o glifo aqui é `⋯`, não o chevron: neste app badge com chevron
 * significa `<select>` nativo (ver GrupoMuscularSelect e DescansoSelect), e
 * dois badges idênticos que fazem coisas diferentes ao toque mentem sobre si.
 */
export function VariacaoControl({
  nomeExercicio,
  variacoes,
  variacoesDia,
  variacaoHojeId,
  onEscolherVariacaoHoje,
  onAddVariacao,
  onRenameVariacao,
  onRemoveVariacao,
}: VariacaoControlProps) {
  const [aberta, setAberta] = useState(false);
  const [adicionando, setAdicionando] = useState(false);
  const [renomeando, setRenomeando] = useState<ExercicioVariacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [localId, setLocalId] = useState(variacaoHojeId);
  const [pendente, setPendente] = useState(false);

  if (!pendente && localId !== variacaoHojeId) {
    setLocalId(variacaoHojeId);
  }

  const nomeAtual = localId ? (variacoes.find((v) => v.id === localId)?.nome ?? "Padrão") : "Padrão";

  async function escolher(id: string | null) {
    if (id === localId) return;
    const anterior = localId;
    setLocalId(id);
    setPendente(true);
    setErro(null);
    try {
      await onEscolherVariacaoHoje(id);
    } catch {
      setLocalId(anterior);
      setErro("Não deu pra trocar a variação.");
    } finally {
      setPendente(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        aria-haspopup="dialog"
        aria-label={`Variação de hoje: ${nomeAtual}. Abrir variações`}
        // after:-inset-y-2 estica só o alvo de toque para 44px, como o
        // -inset-y-2 do select invisível faz nos badges vizinhos.
        className="relative inline-flex h-7 w-fit items-center gap-1.5 rounded-full bg-secondary px-2.5 text-[13px] leading-none font-semibold text-foreground after:absolute after:inset-x-0 after:-inset-y-2 after:content-[''] active:opacity-70"
      >
        <span className="font-medium text-muted-foreground">Variação</span>
        {nomeAtual}
        <MoreHorizontal className="opacity-60" size={14} />
      </button>

      <Sheet open={aberta} onOpenChange={setAberta}>
        <SheetContent side="bottom" className="mx-auto w-full max-w-[430px] rounded-t-2xl border-border bg-card">
          <SheetHeader>
            <SheetTitle>Variações</SheetTitle>
            <SheetDescription>{nomeExercicio} · hoje</SheetDescription>
          </SheetHeader>

          <div className="flex max-h-[60vh] flex-col gap-1.5 overflow-y-auto px-4 pb-4">
            <label className="flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-xl bg-secondary px-3">
              <input
                type="radio"
                name={`variacao-${nomeExercicio}`}
                checked={localId === null}
                disabled={pendente}
                onChange={() => void escolher(null)}
                className="size-5 shrink-0 accent-primary"
              />
              <span className="flex-1 text-[15px] font-semibold">Padrão</span>
              <span className="shrink-0 text-[11px] text-muted-foreground">sem variação</span>
            </label>

            {variacoes.map((v) => {
              const usada = variacaoReferenciada(variacoesDia, v.id);
              return (
                <div key={v.id} className="flex min-h-[52px] items-center gap-2 rounded-xl bg-secondary px-3">
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="radio"
                      name={`variacao-${nomeExercicio}`}
                      checked={localId === v.id}
                      disabled={pendente}
                      onChange={() => void escolher(v.id)}
                      className="size-5 shrink-0 accent-primary"
                    />
                    <span className="flex-1 truncate text-[15px] font-semibold">{v.nome}</span>
                  </label>
                  <button
                    type="button"
                    aria-label={`Renomear ${v.nome}`}
                    onClick={() => setRenomeando(v)}
                    className="shrink-0 p-2 text-muted-foreground active:opacity-60"
                  >
                    <Pencil size={16} />
                  </button>
                  {usada ? (
                    <span className="shrink-0 text-[11px] text-muted-foreground">em uso</span>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Apagar ${v.nome}`}
                      onClick={() => {
                        setErro(null);
                        void onRemoveVariacao(v.id).catch(() => setErro("Não deu pra apagar a variação."));
                      }}
                      className="shrink-0 p-2 text-destructive active:opacity-60"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
              );
            })}

            {variacoes.length === 0 && (
              <p className="py-4 text-center text-[13px] text-muted-foreground">
                Nenhuma variação ainda. Crie uma para trocar o implemento sem duplicar o exercício.
              </p>
            )}

            {/* O "em uso" não é enfeite: apagar uma variação já escolhida em
                algum dia reescreveria o histórico daquele treino. A regra é a
                mesma de antes (variacaoReferenciada), agora com o porquê à
                vista, em vez de o ✕ simplesmente não existir. */}
            {variacoes.some((v) => variacaoReferenciada(variacoesDia, v.id)) && (
              <p className="text-[12px] leading-relaxed text-muted-foreground">
                Variação já usada em algum dia não pode ser apagada: apagar reescreveria o histórico daquele treino.
              </p>
            )}

            {erro && (
              <p role="alert" className="text-[12px] text-destructive">
                {erro}
              </p>
            )}

            <Button
              onClick={() => setAdicionando(true)}
              className="shadow-soft-elevated mt-1 h-[52px] w-full rounded-xl text-[15px] font-bold"
            >
              + Nova variação
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <VariacaoNomeDialog
        open={adicionando}
        title="Nova variação"
        onOpenChange={setAdicionando}
        onConfirm={(nome) => {
          setErro(null);
          void onAddVariacao(nome).catch(() => setErro("Não deu pra criar a variação."));
        }}
      />

      <VariacaoNomeDialog
        open={renomeando !== null}
        title="Renomear variação"
        valorInicial={renomeando?.nome ?? ""}
        onOpenChange={(open) => {
          if (!open) setRenomeando(null);
        }}
        onConfirm={(nome) => {
          if (!renomeando) return;
          setErro(null);
          void onRenameVariacao(renomeando.id, nome).catch(() => setErro("Não deu pra renomear a variação."));
        }}
      />
    </>
  );
}
