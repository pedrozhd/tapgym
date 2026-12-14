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
          className={cn("h-2.5 w-2.5 rounded-full", i < feitas ? "bg-primary" : "bg-foreground/15")}
        />
      ))}
    </span>
  );
}
