import type { MetadataRoute } from "next";

// Só a landing e as páginas públicas interessam a buscador. O app fica atrás
// de login e as rotas de API são do atalho: nada disso deve ser rastreado.
// O `src/proxy.ts` exclui /robots.txt do middleware; sem essa exclusão o
// visitante sem sessão (o robô) era redirecionado pro /login e recebia HTML.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/auth/", "/assinar", "/dashboard", "/treino", "/exercicios", "/exercicio/"],
    },
  };
}
