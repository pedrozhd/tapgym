"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, ListChecks, TrendingUp } from "lucide-react";
import { useAppStore } from "@/lib/store";

const TABS = [
  // "Hoje" mora em /dashboard: é o destino de login, cobrança e middleware,
  // então a URL ficou e só o rótulo mudou.
  { href: "/dashboard", label: "Hoje", icon: ListChecks },
  { href: "/treino", label: "Meu Treino", icon: Dumbbell },
  // `/exercicio/[id]` (singular) é o detalhe de um exercício e pertence à aba
  // Progresso. Um `startsWith("/exercicios")` não pega esse path, antes a
  // tela de detalhe ficava sem nenhuma aba marcada, justamente onde o usuário
  // cai vindo de "Ver histórico do exercício".
  { href: "/exercicios", label: "Progresso", icon: TrendingUp, extraPrefix: "/exercicio/" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const { refresh } = useAppStore();
  const ativa = (tab: (typeof TABS)[number]) =>
    pathname.startsWith(tab.href) || ("extraPrefix" in tab ? pathname.startsWith(tab.extraPrefix) : false);
  const indiceAtivo = TABS.findIndex(ativa);

  return (
    // No fluxo normal (reserva sua própria linha), testado em dispositivo
    // real, um nav flutuante por cima do conteúdo deixava a área útil de
    // rolagem curta demais e escondia permanentemente o fim das listas.
    <nav
      className="flex-none border-t border-border bg-background"
      // min-height a partir da variável em vez de deixar o conteúdo decidir: é
      // ela que o ToastPill usa pra se posicionar acima do nav, então precisa
      // ser verdade e não estimativa.
      style={{ minHeight: "var(--rg-bottom-nav-h)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {/* Sem padding no topo: o indicador da aba ativa encosta na border-t. */}
      {/* Sem gap entre as colunas: o indicador anda de 100% em 100% da
          própria largura, e um gap desalinharia a conta. */}
      <div className="relative grid grid-cols-3 px-2 pb-2">
        {/* A cor não pode ser o único sinal de aba ativa. Fio de 2px encostado
            na borda do nav; é um elemento só, que desliza entre as abas. */}
        {indiceAtivo >= 0 && (
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 left-2 w-[calc((100%-1rem)/3)] px-2 transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(${indiceAtivo * 100}%)` }}
          >
            <span className="block h-0.5 rounded-b-full bg-primary" />
          </span>
        )}
        {TABS.map((tab) => {
          const { href, label, icon: Icon } = tab;
          const active = ativa(tab);
          return (
            <Link
              key={href}
              href={href}
              // A aba Hoje sempre carrega via navegação completa (window.location),
              // de qualquer aba, garante dados frescos com feedback visível de
              // reload. Nas demais abas, tocar na aba já ativa rebusca os dados
              // (é a mesma URL, então o Link sozinho não faria nada).
              onClick={(e) => {
                if (href === "/dashboard") {
                  e.preventDefault();
                  window.location.href = href;
                } else if (active) {
                  refresh();
                }
              }}
              aria-current={active ? "page" : undefined}
              className="relative flex flex-col items-center gap-0.5 pt-2.5 pb-0.5 active:opacity-70"
            >
              <Icon
                size={20}
                strokeWidth={2}
                className={`transition-colors duration-200 ${active ? "text-primary" : "text-muted-foreground"}`}
              />
              <span
                className={`text-[10px] font-bold transition-colors duration-200 ${active ? "text-primary" : "text-muted-foreground"}`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
