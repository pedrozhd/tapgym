import * as React from "react";
import { cn } from "@/lib/utils";

interface SoftCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: "div" | "section" | "button";
  /** Só relevante quando `as="button"`. */
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

/**
 * Superfície de card compartilhada: lisa, sem sombra nem borda, só o
 * `bg-card` contra o fundo e cantos bem arredondados.
 */
export function SoftCard({ as: Tag = "section", className, ...props }: SoftCardProps) {
  return (
    <Tag
      className={cn("rounded-3xl bg-card", className)}
      {...props}
    />
  );
}
