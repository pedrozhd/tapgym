import type { NextConfig } from "next";

const SUPABASE_ORIGIN = "https://otqcniepbpphsdqyujvg.supabase.co";

// next dev roda com NODE_ENV=development; next build/start, com production.
// Vercel sempre faz build, inclusive em preview, então isto nunca vale lá.
const DEV = process.env.NODE_ENV !== "production";

// worker-src blob: é obrigatório pro palco 3D da LP: o DRACOLoader do Three
// cria um Worker via URL.createObjectURL(Blob). Sem isso a CSP deixa o
// renderer subir, mas o loadAsync do .glb nunca resolve, loader TAPGYM
// infinito no desktop (mobile não carrega o 3D).
const CSP = [
  "default-src 'self'",
  // unsafe-eval só em dev: o React em modo de desenvolvimento usa eval() para
  // reconstruir callstack vindo do servidor, e sem isto o console abre um erro
  // a cada carga e o stack trace de qualquer quebra real vem pela metade. Em
  // produção o React nunca usa eval(), então a diretiva não é emitida.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${DEV ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${SUPABASE_ORIGIN}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  // 'self' sozinho barra o resultado do form: /api/stripe/checkout e
  // /api/stripe/portal respondem 303 para o Stripe (checkout.stripe.com,
  // billing.stripe.com), e o Safari/WebKit aplica form-action também ao
  // redirect final, não só ao destino inicial do <form>. Sem isso, o clique
  // em "Assinar"/"Gerenciar assinatura" nunca saía do lugar.
  "form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  // A aba Registro foi fundida na tela Hoje (/dashboard). Link antigo salvo
  // na tela de início do celular continua funcionando.
  async redirects() {
    return [{ source: "/registro", destination: "/dashboard", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
