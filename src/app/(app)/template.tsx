import type { ReactNode } from "react";

/**
 * Entrada de tela na troca de aba. `template` (e não `layout`) porque o Next
 * remonta o template a cada navegação, e é a remontagem que dispara a
 * animação; o layout persiste e não animaria nada.
 *
 * As classes de flex repetem o que o shell espera de um filho direto
 * (cabeçalho fixo + `main` rolável), senão a rolagem da tela quebra.
 */
export default function AppTemplate({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col duration-200 animate-in fade-in slide-in-from-bottom-1">
      {children}
    </div>
  );
}
