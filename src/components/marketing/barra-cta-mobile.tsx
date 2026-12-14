"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Barra fixa no rodapé da LP no celular, com o preço e o botão de cadastro.
 * Aparece depois que o topo da página (`#lp-topo`) sai da tela e some enquanto
 * a seção de preço (`#preco`) está visível: nos dois lugares o mesmo botão já
 * está na tela, e repetir embaixo seria ruído.
 */
export function BarraCtaMobile({ children }: { children: ReactNode }) {
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const alvos = ["lp-topo", "preco"].map((id) => document.getElementById(id)).filter((el) => el !== null);
    const naTela = new Set<Element>();
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (e.isIntersecting) naTela.add(e.target);
        else naTela.delete(e.target);
      }
      setVisivel(naTela.size === 0);
    });
    alvos.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div
      // `inert` tira o botão do foco e do leitor de tela enquanto a barra está
      // fora da tela; só esconder com transform deixaria um botão invisível
      // no caminho do teclado.
      inert={!visivel}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-5 pt-3 transition-transform duration-300 md:hidden ${
        visivel ? "translate-y-0" : "translate-y-full"
      }`}
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">{children}</div>
    </div>
  );
}
