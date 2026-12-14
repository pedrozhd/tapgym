# Linguagem visual preto e branco

Data: 2026-12-14. Substitui a direção de `2026-07-07-dashboard-soft-ui-design.md` (soft UI escuro com acento lime).

## Intenção

O dono do produto considera o visual atual bom, mas quer algo mais minimal e mais arredondado, em preto e branco. Comparou três paletas em mockup (Solarized, preto e branco, papel claro) e escolheu preto e branco. A landing page também perde o lime.

Mockup de referência: `.superpowers/brainstorm/1304-1797256475/content/paletas.html`, opção B (arquivo local, fora do git).

## Objetivos

- Paleta única preta e branca em todo o site: app, login, `/assinar`, páginas legais e landing.
- Superfícies lisas: sai o relevo neumórfico (sombra dupla) e sai todo brilho colorido.
- Cantos mais redondos e botão principal em pílula.
- Depois da base, uma passada por cada tela do app para acertar o que os tokens não alcançam.

## Fora do escopo

- Reorganizar o conteúdo ou o layout das telas. A estrutura de cada tela fica como está.
- Redesenhar a landing. Ela só troca de cor (tokens e os hex da cena 3D).
- Trocar a fonte. Satoshi fica, e a escala de `typography.tsx` não muda.
- Tema claro. O app continua com uma paleta só.
- Skeletons no lugar de "Carregando...", `role="status"` no toast, emoji em textos, cores do PDF exportado. São dívidas conhecidas, não entram aqui.
- Qualquer mudança em acesso, cobrança, API do atalho ou banco.

## Anti-objetivos

- Ficar "meio trocado": tela com resto de lime, de sombra dupla ou de borda decorativa ao lado de tela nova.
- Perder sinal de estado por falta de cor. Onde a cor era o reforço (tendência, aba ativa, grupo muscular), o outro sinal (ícone, fio, nome escrito) tem que continuar lá.
- Cinza abaixo de 4,5:1 para texto.

## Abordagens consideradas

1. **Só a base.** Trocar tokens, sombras, raio e botão em `globals.css`, `soft-card.tsx` e `button.tsx`. Barato, mas deixa brilho no gráfico, bordas misturadas no Registro e cores de grupo muscular sem tratar.
2. **Base e depois tela por tela.** A opção 1 mais uma passada em cada tela, folha e diálogo. **Escolhida pelo dono**: a 1 sozinha deixa o app com cara de meio trocado, principalmente no Registro, a tela mais usada.
3. **Base, telas e novo layout.** Descartada: o visual atual foi descrito como bom, não há pedido de reorganização.

## Decisões do dono

- Paleta preto e branco (opção B do mockup).
- Landing sem lime.
- Abordagem 2.

## Decisões minhas (o dono pode derrubar)

### Tokens

Uma paleta só, declarada em `:root`. O bloco `.dark` e os valores claros de hoje saem. `theme.tsx` continua pondo a classe `dark` no `<html>`, porque variantes `dark:` de componentes shadcn ainda dependem dela.

| Token | Valor |
| --- | --- |
| `background` | `#000000` |
| `card`, `popover` | `#121212` |
| `secondary`, `muted`, `accent` | `#1c1c1e` |
| `foreground` e os `*-foreground` sobre superfície escura | `#f5f5f5` |
| `muted-foreground` | `#8e8e93` |
| `primary`, `ring`, `success` | `#ffffff` |
| `primary-foreground`, `success-foreground` | `#000000` |
| `border` | `#242426` |
| `input` | `#2c2c2e` |
| `destructive` | `#f87171` (fica) |
| `warning` | `#f59e0b` (fica) |
| `info` | `#8e8e93` |
| `destructive-foreground`, `warning-foreground`, `info-foreground` | ficam como estão hoje (escuros, ficam sobre a cor) |

`themeColor` em `src/app/layout.tsx` vira `#000000`.

Cor continua existindo só onde tem função: vermelho para erro, ação destrutiva e qualidade ruim; âmbar para o aviso de fim de teste e qualidade razoável.

### Elevação

Sem sombra. As classes `shadow-soft-elevated`, `-subtle` e `-pressed` e as variáveis `--shadow-soft-*` são apagadas, junto com todo uso (17 arquivos). `SoftCard` mantém o nome e os 11 importadores, mas perde a prop `elevation`. Card se distingue do fundo só pelo `bg-card`.

Os `pt-6` do `<main>` que existiam para a sombra não ser cortada pelo overflow (dashboard, registro, treino, exercícios e `/exercicio/[id]`) deixam de ter motivo e viram `pt-2`, com os comentários que os explicam apagados.

Aninhamento sem sombra: superfície direto no fundo da tela é `bg-card`. Row dentro de card, folha ou diálogo é `bg-secondary`, não `bg-background` (que sem sombra viraria um buraco preto dentro do `#121212`).

Primitivos shadcn: a folha (`ui/sheet.tsx`) perde o `shadow-lg`. O diálogo (`ui/dialog.tsx`) vira `rounded-3xl` e **mantém** o `ring-1 ring-foreground/10`, que é o fio que o separa do overlay escuro, e mantém o rodapé como está.

### Raio

| Elemento | Hoje | Novo |
| --- | --- | --- |
| Card de conteúdo | `rounded-2xl` | `rounded-3xl` |
| Row de lista | `rounded-2xl` | `rounded-2xl` |
| Row de edição, input, select | `rounded-xl` | `rounded-2xl` |
| Botão (`Button`, todas as variantes) | `rounded-lg` | `rounded-full` |
| Badge, pill, toast, avatar | `rounded-full` | `rounded-full` |

`--radius` fica em `0.75rem`. Sheets e diálogos seguem o card.

Pílula vale para todo `Button` do app: os tamanhos com raio próprio (`xs`, `sm`, `icon-xs`, `icon-sm`) também viram `rounded-full`, e as chamadas que hoje sobrescrevem com `rounded-xl` ou `rounded-2xl` no `className` perdem essa classe. Os CTAs da landing (`<a>` em `src/app/page.tsx`) **não** mudam de forma: lá só troca cor.

### O que a passada por tela precisa acertar

- **Brilhos:** `glow` do `Sparkline`, `drop-shadow` na linha e no ponto do gráfico de `/exercicio/[id]`, `shadow-[...]` da barra líder em `volume-series-por-grupo-card.tsx`. Todos saem.
- **Gráfico de `/exercicio/[id]`:** primeira linha em branco, segunda em `muted-foreground` tracejada, para as duas se distinguirem sem cor.
- **Barras de volume:** líder em `bg-primary`, resto em `bg-primary/30`, trilha em `bg-border`. Mesma lógica de hoje, sem brilho.
- **Grupo muscular:** as quatro famílias de cor em `grupo-muscular-select.tsx` viram um badge neutro (`bg-secondary text-foreground`). O mapa `REGIAO_GRUPO_MUSCULAR` em `grupos-musculares.ts` sai se ficar sem uso.
- **Tendência de carga:** ícone mais `text-foreground`. Estagnada continua com ícone próprio em `destructive`.
- **Aba ativa da bottom nav:** fio de 2px e `aria-current` ficam, agora em branco.
- **Registro:** as bordas decorativas (badges `stroke`, pílulas de série, banner de progressão com `border-success/30`) viram superfícies lisas em `bg-card` ou `bg-secondary`. `border-t` de rodapé pode ficar.
- **Ícones:** `←` em `app-header.tsx` (duas ocorrências), `✕` em `treino-dia-card.tsx` e `✓` em `assinar/page.tsx` e `src/app/page.tsx` viram ícones do Lucide.
- **Ênfase que era só `text-primary`:** branco sobre texto `#f5f5f5` não destaca. Sobre texto cinza (eyebrows) continua destacando e fica. Os links das páginas legais (`src/lib/legal/markdown.tsx`) passam a ter sublinhado permanente. O valor do grupo líder no card de volume já tem a barra cheia como segundo sinal e fica.
- **Legenda do gráfico de `/exercicio/[id]`:** o marcador de Reps vira um anel vazado, para casar com a linha tracejada e não depender de branco contra cinza.
- **Delta negativo** em `exercicio-mais-evoluido-card.tsx` continua em `destructive`.
- **Cinza translúcido:** os quatro `text-muted-foreground/60` e `/70` (`qualidade-picker.tsx`, `reps-card.tsx`, `exercicio-row.tsx`, `exercicio-mais-evoluido-card.tsx`) sobem para `text-muted-foreground` cheio.
- **Foco de input:** o `input:focus { outline: none }` global ganha substituto com `focus-visible` e `ring`, agora branco. Os inputs inline que zeram o anel com `focus-visible:ring-0` (`carga-card.tsx`, `treino-dia-card.tsx`, `treino-exercicio-row.tsx`) perdem essa classe e passam a mostrar o mesmo anel.
- **Variantes `dark:`** em `carga-card.tsx`, `treino-dia-card.tsx` e `treino-exercicio-row.tsx` são resolvidas para o valor escuro e removidas. As de `ui/button`, `ui/input` e `ui/toggle` (shadcn) ficam.

### Landing

Recebe os tokens novos por herança, sem mexer em layout nem em animação. Os hex cravados em `three/scene.ts` e `three/screen-texture.ts` trocam todos pelo equivalente da tabela de tokens: lime vira `#ffffff`, `#08090b` e `#0a0b0d` viram `#000000` (inclusive fundo e névoa da cena, senão o canvas emenda com a página), `#111317` vira `#121212`, `#16181c` vira `#1c1c1e`, `#ededed` vira `#f5f5f5`, `#8a8f94` vira `#8e8e93`.

### Documentação

- `docs/DESIGN-SYSTEM.md`: reescrever as seções 1, 2, 5 e 6 e corrigir toda menção a sombra, `elevation`, brilho, lime e cor por região nas seções 4, 7, 8, 9, 10 e 11.
- Comentários que ficam falsos: o topo de `src/lib/theme.tsx` e o bloco de comentário dos tokens em `src/app/globals.css`.
- `docs/CEREBRO.md` seção 10: trocar a linha de soft UI.

## Restrições

- `AGENTS.md`: ler o guia do Next em `node_modules/next/dist/docs/` antes de escrever código de framework.
- Regras do design system que continuam valendo: `h-svh` no shell, alvo de toque de 44px, `tabular-nums` em número que muda, animar só `transform` e `opacity`, sem hex solto em componente, sem travessão em texto de tela.
- Sem suíte de testes. Verificação: `npm run lint`, `npx tsc --noEmit`, `npm run build`, os três limpos, sem dev server de pé durante o build.

## O que fica com quem implementa

- A ordem das telas (sugestão: base, Registro, Dashboard, Treino, Histórico e detalhe, folhas e diálogos, landing, docs).
- Em cada um dos cerca de 53 usos de `rounded-xl`, decidir pela tabela de raio qual é row de edição ou input (sobe) e qual é outra coisa.
- Estados de toque e pressionado dos controles sem sombra (`active:opacity-*` já é o padrão).
- Conferência visual: as telas do app ficam atrás de login Google, então a checagem final em aparelho é do dono.
