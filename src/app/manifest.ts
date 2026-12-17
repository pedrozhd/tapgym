import type { MetadataRoute } from "next";

// Faz o ícone da Tela de Início do iPhone abrir o app em tela cheia, sem a
// barra do Safari. start_url é /dashboard, o mesmo destino do login: sem
// sessão, o proxy manda pro /login como em qualquer rota do app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TapGym",
    short_name: "TapGym",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#000000",
    theme_color: "#000000",
    icons: [{ src: "/icon.png", sizes: "1024x1024", type: "image/png" }],
  };
}
