import { cn } from "@/lib/utils";

interface Props {
  feitas: number;
  total: number;
  className?: string;
}

/**
 * Uma bolinha por série prescrita, cheia quando feita. Série além da meta
 * ganha bolinha extra em vez de sumir. O número exato vai como texto pra
 * leitor de tela; as bolinhas em si são decoração.
 */
export function SeriesDots({ feitas, total, className }: Props) {
  const quantidade = Math.max(total, feitas);
  return (
    <span className={cn("flex shrink-0 items-center gap-1.5", className)}>
      <span className="sr-only">
        {feitas} de {total} séries feitas
      </span>
      {Array.from({ length: quantidade }, (_, i) => (
        <span
          key={i}
          aria-hidden
          // Transição, não animação: só roda quando a bolinha MUDA de estado
          // (série salva), e não em todas as já cheias a cada carregamento. A
          // curva passa um pouco do tamanho final, que é o "pulso".
          className={cn(
            "h-2.5 w-2.5 rounded-full transition-[scale,background-color] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
            i < feitas ? "scale-100 bg-primary" : "scale-[0.8] bg-foreground/15",
          )}
        />
      ))}
    </span>
  );
}
