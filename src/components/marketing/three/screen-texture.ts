import * as THREE from "three";

const SCREEN_MESH_NAME = "baf05346569e3be49c2a";
const W = 640;
const H = 1440;
// A malha da tela amplia essa textura no 3D, sem essa folga de resolução
// (e o ctx.scale abaixo) o texto sai borrado. 2x (1280x2880) é suficiente
// pro tamanho que o celular ocupa na cena sem chegar perto do limite de
// textura de GPUs mais antigas (tipicamente 4096px por lado).
const CANVAS_SCALE = 2;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const FONTE = "-apple-system, Segoe UI, sans-serif";
const BRANCO = "#ffffff";
const TEXTO = "#f5f5f5";
const CINZA = "#8e8e93";
const CARD = "#121212";
const SECUNDARIO = "#1c1c1e";

function texto(
  ctx: CanvasRenderingContext2D,
  valor: string,
  x: number,
  y: number,
  fonte: string,
  cor: string,
  alinhamento: CanvasTextAlign = "left",
) {
  ctx.font = `${fonte} ${FONTE}`;
  ctx.fillStyle = cor;
  ctx.textAlign = alinhamento;
  ctx.fillText(valor, x, y);
}

function caixa(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, cor: string) {
  ctx.fillStyle = cor;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

/** Bolinhas de série, alinhadas à direita em `xDireita`. */
function bolinhas(ctx: CanvasRenderingContext2D, xDireita: number, y: number, feitas: number, total: number) {
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i < feitas ? BRANCO : "rgba(245,245,245,0.15)";
    ctx.beginPath();
    ctx.arc(xDireita - (total - 1 - i) * 26 - 9, y, 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Bloco de carga ou reps: rótulo, valor e os botões de menos e mais. */
function blocoPasso(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, rotulo: string, valor: string) {
  caixa(ctx, x, y, w, 150, 26, SECUNDARIO);
  texto(ctx, rotulo, x + 22, y + 40, "700 16px", CINZA);
  [x + 46, x + w - 46].forEach((cx, i) => {
    ctx.fillStyle = "rgba(245,245,245,0.1)";
    ctx.beginPath();
    ctx.arc(cx, y + 98, 26, 0, Math.PI * 2);
    ctx.fill();
    texto(ctx, i === 0 ? "−" : "+", cx, y + 108, "600 30px", TEXTO, "center");
  });
  texto(ctx, valor, x + w / 2, y + 114, "800 46px", BRANCO, "center");
}

function linhaExercicio(
  ctx: CanvasRenderingContext2D,
  y: number,
  nome: string,
  resumo: string,
  feitas: number,
  total: number,
) {
  caixa(ctx, 32, y, W - 64, 108, 28, CARD);
  texto(ctx, nome, 62, y + 48, "700 24px", BRANCO);
  texto(ctx, resumo, 62, y + 80, "500 19px", CINZA);
  bolinhas(ctx, W - 62, y + 54, feitas, total);
}

/** Fundo, barra de status e a navegação de três abas, comuns a todas as telas. */
function moldura(ctx: CanvasRenderingContext2D, abaAtiva: number) {
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, W, H);

  texto(ctx, "9:41", 36, 56, "600 22px", TEXTO);
  texto(ctx, "100%", W - 36, 56, "600 22px", TEXTO, "right");

  const navH = 128;
  const navY = H - navH;
  ctx.strokeStyle = "#242426";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, navY);
  ctx.lineTo(W, navY);
  ctx.stroke();

  const abas = ["Hoje", "Meu Treino", "Progresso"];
  const slot = W / abas.length;
  abas.forEach((aba, i) => {
    const cx = slot * i + slot / 2;
    const cor = i === abaAtiva ? BRANCO : CINZA;
    ctx.strokeStyle = cor;
    ctx.lineWidth = 3;
    roundRect(ctx, cx - 15, navY + 26, 30, 30, 9);
    ctx.stroke();
    texto(ctx, aba, cx, navY + 86, "700 17px", cor, "center");
  });
}

/** Linha de lista com título, resumo e um texto à direita. */
function linhaLista(ctx: CanvasRenderingContext2D, y: number, titulo: string, resumo: string, direita: string) {
  caixa(ctx, 32, y, W - 64, 108, 28, CARD);
  texto(ctx, titulo, 62, y + 48, "700 24px", BRANCO);
  texto(ctx, resumo, 62, y + 80, "500 19px", CINZA);
  texto(ctx, direita, W - 62, y + 62, "700 20px", CINZA, "right");
}

// Tela "Hoje": treino do dia, exercício aberto com o registro da série e os
// próximos da lista.
function telaHoje(ctx: CanvasRenderingContext2D) {
  moldura(ctx, 0);

  texto(ctx, "Bom treino,", 36, 128, "500 22px", CINZA);
  texto(ctx, "Pedro", 36, 174, "800 40px", BRANCO);
  ctx.fillStyle = SECUNDARIO;
  ctx.beginPath();
  ctx.arc(W - 64, 144, 30, 0, Math.PI * 2);
  ctx.fill();
  texto(ctx, "P", W - 64, 153, "700 24px", TEXTO, "center");

  // Treino de hoje, com o progresso por exercício.
  caixa(ctx, 32, 214, W - 64, 176, 34, CARD);
  texto(ctx, "TREINO DE HOJE", 62, 262, "700 16px", CINZA);
  texto(ctx, "Perna", 62, 316, "800 42px", BRANCO);
  texto(ctx, "1 de 4 exercícios", W - 62, 312, "600 20px", CINZA, "right");
  caixa(ctx, 62, 346, W - 124, 10, 5, SECUNDARIO);
  caixa(ctx, 62, 346, (W - 124) * 0.25, 10, 5, BRANCO);

  texto(ctx, "Exercícios de hoje", 36, 446, "700 22px", BRANCO);

  // Exercício aberto: é aqui que a série é registrada.
  const y0 = 470;
  caixa(ctx, 32, y0, W - 64, 492, 34, CARD);
  texto(ctx, "Agachamento livre", 62, y0 + 56, "700 26px", BRANCO);
  texto(ctx, "4 séries · 6 a 8 reps", 62, y0 + 90, "500 19px", CINZA);
  bolinhas(ctx, W - 62, y0 + 60, 2, 4);

  const blocoW = (W - 124 - 14) / 2;
  blocoPasso(ctx, 62, y0 + 118, blocoW, "CARGA (KG)", "85");
  blocoPasso(ctx, 62 + blocoW + 14, y0 + 118, blocoW, "REPS", "6");

  const qualidades = ["Boa", "Razoável", "Ruim"];
  const pilulaW = (W - 124 - 20) / 3;
  qualidades.forEach((q, i) => {
    const px = 62 + i * (pilulaW + 10);
    caixa(ctx, px, y0 + 288, pilulaW, 60, 30, i === 0 ? BRANCO : SECUNDARIO);
    texto(ctx, q, px + pilulaW / 2, y0 + 326, "700 20px", i === 0 ? "#000000" : TEXTO, "center");
  });

  caixa(ctx, 62, y0 + 372, W - 124, 84, 42, BRANCO);
  texto(ctx, "Salvar série 3", W / 2, y0 + 424, "800 26px", "#000000", "center");

  linhaExercicio(ctx, 982, "Leg press", "3 séries · 10 a 12 reps", 0, 3);
  linhaExercicio(ctx, 1106, "Stiff", "3 séries · 8 a 10 reps", 0, 3);
}

// Tela "Meu Treino": a semana em faixa e o treino do dia selecionado.
function telaMeuTreino(ctx: CanvasRenderingContext2D) {
  moldura(ctx, 1);
  texto(ctx, "Meu Treino", 36, 158, "800 36px", BRANCO);

  const dias = [
    ["SEG", "Pe"],
    ["TER", "Pn"],
    ["QUA", "·"],
    ["QUI", "Pe"],
    ["SEX", "Pn"],
    ["SÁB", "·"],
    ["DOM", "·"],
  ];
  const celulaW = (W - 64 - 6 * 10) / 7;
  dias.forEach(([dia, sigla], i) => {
    const x = 32 + i * (celulaW + 10);
    const ativo = i === 1;
    caixa(ctx, x, 200, celulaW, 112, 24, ativo ? BRANCO : CARD);
    texto(ctx, dia, x + celulaW / 2, 244, "700 15px", ativo ? "#555555" : CINZA, "center");
    texto(ctx, sigla, x + celulaW / 2, 286, "800 22px", ativo ? "#000000" : sigla === "·" ? "#48484a" : BRANCO, "center");
  });

  texto(ctx, "TERÇA", 36, 388, "700 16px", CINZA);
  caixa(ctx, W - 32 - 190, 352, 190, 56, 28, SECUNDARIO);
  texto(ctx, "Trocar treino", W - 32 - 95, 388, "700 19px", TEXTO, "center");

  texto(ctx, "Perna", 36, 476, "800 44px", BRANCO);
  texto(ctx, "4 exercícios", W - 36, 470, "500 20px", CINZA, "right");

  linhaLista(ctx, 510, "Agachamento livre", "4 × 6 a 8 · 3min · Quadríceps", "›");
  linhaLista(ctx, 634, "Leg press", "3 × 10 a 12 · 2min · Quadríceps", "›");
  linhaLista(ctx, 758, "Stiff", "3 × 8 a 10 · 2min · Posterior", "›");
  linhaLista(ctx, 882, "Panturrilha em pé", "4 × 12 a 15 · 1min · Panturrilha", "›");

  ctx.strokeStyle = "#3a3a3c";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  roundRect(ctx, 32, 1008, W - 64, 84, 28);
  ctx.stroke();
  ctx.setLineDash([]);
  texto(ctx, "+ Adicionar exercício", W / 2, 1058, "700 20px", CINZA, "center");
}

// Tela de histórico de um exercício: a carga subindo sessão a sessão.
function telaHistorico(ctx: CanvasRenderingContext2D) {
  moldura(ctx, 2);
  texto(ctx, "‹", 36, 160, "600 44px", TEXTO);
  texto(ctx, "Agachamento livre", 76, 156, "800 30px", BRANCO);

  caixa(ctx, 32, 200, W - 64, 520, 34, CARD);
  texto(ctx, "CARGA", 62, 250, "700 16px", CINZA);
  texto(ctx, "85 kg", 62, 326, "800 62px", BRANCO);
  caixa(ctx, W - 62 - 120, 282, 120, 50, 25, BRANCO);
  texto(ctx, "+5 kg", W - 62 - 60, 315, "800 20px", "#000000", "center");

  const pontos = [0.18, 0.26, 0.26, 0.42, 0.5, 0.5, 0.68, 0.76, 1];
  const gx = 72;
  const gw = W - 144;
  const gBase = 660;
  const gAlt = 250;
  ctx.strokeStyle = "#242426";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const y = gBase - (gAlt / 3) * i;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + gw, y);
    ctx.stroke();
  }
  ctx.strokeStyle = BRANCO;
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  pontos.forEach((p, i) => {
    const x = gx + (gw / (pontos.length - 1)) * i;
    const y = gBase - gAlt * p;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.fillStyle = BRANCO;
  ctx.beginPath();
  ctx.arc(gx + gw, gBase - gAlt, 11, 0, Math.PI * 2);
  ctx.fill();

  texto(ctx, "Últimas sessões", 36, 790, "700 22px", BRANCO);
  linhaLista(ctx, 814, "85 kg × 6", "Hoje · Boa", "Recorde");
  linhaLista(ctx, 938, "80 kg × 8", "Sexta · Boa", "");
  linhaLista(ctx, 1062, "80 kg × 7", "Terça · Razoável", "");
}

// Tela "Progresso": constância das últimas semanas, recordes e séries por grupo.
function telaProgresso(ctx: CanvasRenderingContext2D) {
  moldura(ctx, 2);
  texto(ctx, "Progresso", 36, 158, "800 36px", BRANCO);

  caixa(ctx, 32, 200, W - 64, 290, 34, CARD);
  texto(ctx, "FREQUÊNCIA", 62, 250, "700 16px", CINZA);
  texto(ctx, "11 treinos", 62, 312, "800 42px", BRANCO);
  texto(ctx, "últimas 12 semanas", W - 62, 250, "500 18px", CINZA, "right");
  const niveis = [1, 2, 2, 1, 2, 2, 0, 2, 2, 2, 1, 2];
  const qW = (W - 124 - 11 * 8) / 12;
  niveis.forEach((n, i) => {
    caixa(ctx, 62 + i * (qW + 8), 350, qW, qW, 9, n === 2 ? BRANCO : n === 1 ? "#48484a" : SECUNDARIO);
  });
  texto(ctx, "Branco é semana completa.", 62, 446, "500 18px", CINZA);

  texto(ctx, "Recordes recentes", 36, 556, "700 22px", BRANCO);
  linhaLista(ctx, 580, "Agachamento livre", "85 kg × 6 · hoje", "Recorde");
  linhaLista(ctx, 704, "Leg press", "180 kg × 12 · sexta", "Recorde");

  caixa(ctx, 32, 836, W - 64, 330, 34, CARD);
  texto(ctx, "SÉRIES POR GRUPAMENTO", 62, 886, "700 16px", CINZA);
  const grupos: [string, number, string][] = [
    ["Quadríceps", 12, "12 · na faixa"],
    ["Peito", 9, "9 · falta 1"],
    ["Costas", 8, "8 · faltam 2"],
  ];
  grupos.forEach(([nome, series, situacao], i) => {
    const y = 934 + i * 76;
    texto(ctx, nome, 62, y, "600 22px", TEXTO);
    texto(ctx, situacao, W - 62, y, "700 20px", series >= 10 ? BRANCO : CINZA, "right");
    caixa(ctx, 62, y + 16, W - 124, 12, 6, SECUNDARIO);
    ctx.fillStyle = "rgba(245,245,245,0.15)";
    ctx.fillRect(62 + (W - 124) * 0.4, y + 16, (W - 124) * 0.4, 12);
    caixa(ctx, 62, y + 16, ((W - 124) * series) / 25, 12, 6, BRANCO);
  });
}

/**
 * Uma tela por painel do palco: o celular troca de tela conforme a rolagem
 * muda de painel. São desenhos à mão, sem vínculo com os componentes reais:
 * quando uma tela do app mudar de cara, o desenho precisa acompanhar.
 */
const TELAS = [telaHoje, telaMeuTreino, telaHistorico, telaProgresso];

/** Duração da troca de tela (ms). */
const TROCA_MS = 320;

function normalizeUVs(geometry: THREE.BufferGeometry) {
  const uv = geometry.attributes.uv as THREE.BufferAttribute;
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const spanU = maxU - minU || 1;
  const spanV = maxV - minV || 1;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (uv.getX(i) - minU) / spanU, (uv.getY(i) - minV) / spanV);
  }
  uv.needsUpdate = true;
}

export interface TelaHandle {
  /** Troca a tela do celular pelo índice do painel (0 a 3), com transição. */
  setTela: (indice: number) => void;
  dispose: () => void;
}

/** Brilho próprio da tela, pra ela não depender só das luzes da cena. */
const BRILHO_TELA = 0.35;

export function applyScreenMockup(
  model: THREE.Object3D,
  renderer: THREE.WebGLRenderer,
  maxAnisotropy = 1,
): TelaHandle | null {
  let screenMesh: THREE.Mesh | null = null;
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh && child.name === SCREEN_MESH_NAME) {
      screenMesh = child as THREE.Mesh;
    }
  });
  if (!screenMesh) return null;
  const mesh: THREE.Mesh = screenMesh;

  normalizeUVs(mesh.geometry as THREE.BufferGeometry);

  // Uma textura por tela, desenhada e enviada à placa de vídeo UMA vez, aqui,
  // enquanto a cena ainda está carregando. Trocar de tela depois é só apontar
  // o material pra outra textura já pronta. A versão anterior redesenhava um
  // canvas de 1280x2880 e reenviava a textura a cada quadro da transição, e
  // isso travava a rolagem.
  const texturas: THREE.CanvasTexture[] = [];
  for (const desenhar of TELAS) {
    const canvas = document.createElement("canvas");
    canvas.width = W * CANVAS_SCALE;
    canvas.height = H * CANVAS_SCALE;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    // Desenha em coordenadas "lógicas" (640x1440); o scale faz o traço real
    // sair na resolução mais alta do canvas sem reescrever as telas.
    ctx.scale(CANVAS_SCALE, CANVAS_SCALE);
    desenhar(ctx);

    const textura = new THREE.CanvasTexture(canvas);
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.flipY = false;
    // Reduz o borrão em ângulos oblíquos (o celular é visto de lado na cena).
    textura.anisotropy = maxAnisotropy;
    renderer.initTexture(textura);
    texturas.push(textura);
  }

  const mat = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
  mat.map = texturas[0];
  mat.color.setRGB(1, 1, 1);
  mat.emissiveMap = texturas[0];
  mat.emissive.setRGB(1, 1, 1);
  mat.emissiveIntensity = BRILHO_TELA;
  mat.roughness = 0.35;
  mat.metalness = 0;
  mat.needsUpdate = true;

  // Transição barata: a tela escurece, troca de textura no escuro e acende de
  // novo. Só mexe em dois números do material por quadro, nada é redesenhado.
  let atual = 0;
  let rafId = 0;

  function brilho(fator: number) {
    mat.color.setScalar(fator);
    mat.emissiveIntensity = BRILHO_TELA * fator;
  }

  function setTela(indice: number) {
    const alvo = Math.max(0, Math.min(texturas.length - 1, indice));
    if (alvo === atual) return;
    atual = alvo;
    cancelAnimationFrame(rafId);

    const inicio = performance.now();
    let trocou = false;
    const quadro = (agora: number) => {
      const t = Math.min(1, (agora - inicio) / TROCA_MS);
      if (t >= 0.5 && !trocou) {
        trocou = true;
        mat.map = texturas[alvo];
        mat.emissiveMap = texturas[alvo];
      }
      brilho(Math.abs(1 - 2 * t));
      if (t < 1) rafId = requestAnimationFrame(quadro);
    };
    rafId = requestAnimationFrame(quadro);
  }

  return {
    setTela,
    dispose: () => {
      cancelAnimationFrame(rafId);
      texturas.forEach((t) => t.dispose());
    },
  };
}
