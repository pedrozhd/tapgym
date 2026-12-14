"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useIOS } from "@/lib/use-ios";

/**
 * Presets em segundos. `null` é o desligado, e é a primeira opção do seletor:
 * desligar tem que ser uma escolha, não "apague o campo".
 *
 * Nunca use 0 para desligado. O atalho ramifica em "tem algum valor" e 0 tem
 * valor: dispararia um timer de zero segundo.
 */
const PRESETS: { valor: number | null; rotulo: string }[] = [
  { valor: null, rotulo: "Nenhum" },
  { valor: 45, rotulo: "45s" },
  { valor: 60, rotulo: "60s" },
  { valor: 90, rotulo: "90s" },
  { valor: 120, rotulo: "2min" },
  { valor: 180, rotulo: "3min" },
];

/** "90s", "2min": o mesmo rótulo do seletor, pra resumir o descanso na linha do exercício. */
export function rotuloDescanso(segundos: number) {
  return segundos % 60 === 0 ? `${segundos / 60}min` : `${segundos}s`;
}

interface DescansoSelectProps {
  value: number | null;
  onChange: (value: number | null) => Promise<void>;
}

/**
 * Descanso entre séries, na row do exercício em Meu Treino.
 *
 * **Só renderiza no iOS**, pelo mesmo motivo do `AtalhoCard`: quem dispara o
 * timer é o atalho, o app Atalhos é exclusivo do iPhone, e fora dele este
 * controle gravaria no banco sem nunca fazer nada acontecer. É a mesma
 * assimetria que o CEREBRO §1 assume e que a landing trata dizendo "Atalho no
 * iPhone" em vez de prometer à metade do público algo que ela não pode ter.
 *
 * Consequência aceita: quem tem iPhone mas monta a ficha no desktop não vê o
 * controle ali, e ajusta pelo próprio iPhone. O valor é da conta, não do
 * aparelho, então o que foi escolhido no iPhone vale em todo lugar.
 *
 * Era seis chips de 44px, que enrolavam em duas linhas e viravam o elemento
 * mais barulhento da row. E com `--accent` e `--secondary` sendo o mesmo
 * tom, o chip ativo só se distinguia pela cor do texto.
 * Como badge, o valor está escrito e não depende desse contraste.
 */
export function DescansoSelect({ value, onChange }: DescansoSelectProps) {
  const ehIOS = useIOS();

  // Estado otimista: gravar passa por `updatePrescricao` -> `refresh()`, que
  // refaz dez tabelas. Sem isto, na rede da academia o badge não mexe por ~1s
  // e o que o banco guarda deixa de ser o que a tela mostra.
  const [local, setLocal] = useState(value);
  const [pendente, setPendente] = useState(false);

  // `undefined` até o useIOS checar no cliente; não renderizar nada nesse
  // intervalo é o que evita mismatch de hidratação (ver use-ios.ts).
  if (ehIOS !== true) return null;

  // Resync quando o valor muda por fora (refresh, reordenação), ajustado
  // durante o render em vez de num efeito, para não custar um commit extra.
  if (!pendente && local !== value) {
    setLocal(value);
  }

  async function escolher(novo: number | null) {
    if (novo === local) return;
    const anterior = local;
    setLocal(novo);
    setPendente(true);
    try {
      await onChange(novo);
    } catch {
      setLocal(anterior);
    } finally {
      setPendente(false);
    }
  }

  // Valor gravado fora dos presets (pelo SQL editor, ou por um preset que mude
  // depois) entra como opção extra. Sem isto o <select> ficaria sem opção
  // correspondente e renderizaria vazio, e a pessoa leria "sem descanso"
  // enquanto o atalho continua tocando o timer.
  const foraDosPresets = local !== null && !PRESETS.some((p) => p.valor === local);
  const opcoes = foraDosPresets ? [...PRESETS, { valor: local, rotulo: rotuloDescanso(local) }] : PRESETS;

  return (
    // Mesmo desenho do GrupoMuscularSelect: o <select> nativo é o controle
    // real, invisível por cima do badge. No iPhone isso abre o seletor nativo
    // do iOS, melhor que qualquer dropdown desenhado à mão.
    <span className="relative inline-flex w-fit">
      <select
        aria-label="Descanso entre séries"
        value={local === null ? "" : String(local)}
        disabled={pendente}
        onChange={(e) => void escolher(e.target.value === "" ? null : Number(e.target.value))}
        // -inset-y-2 estica só a área de toque: o badge tem 28px de altura, o
        // alvo fica com 44px sem mudar o visual.
        className="peer absolute inset-x-0 -inset-y-2 z-10 cursor-pointer appearance-none opacity-0"
      >
        {opcoes.map((p) => (
          <option key={String(p.valor)} value={p.valor === null ? "" : String(p.valor)}>
            {p.rotulo}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className={`pointer-events-none inline-flex h-7 items-center gap-1.5 rounded-full bg-foreground/10 px-2.5 text-[13px] leading-none peer-active:opacity-70 peer-disabled:opacity-60 peer-focus-visible:ring-2 peer-focus-visible:ring-ring ${
          local === null ? "font-normal text-foreground" : "font-semibold text-foreground"
        }`}
      >
        {local === null ? (
          "Descanso"
        ) : (
          <>
            <span className="font-normal">Descanso</span>
            {rotuloDescanso(local)}
          </>
        )}
        <ChevronDown className="opacity-60" size={13} />
      </span>
    </span>
  );
}
