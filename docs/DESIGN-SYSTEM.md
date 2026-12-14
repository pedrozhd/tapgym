# Design system do app

Linguagem visual do RealGains: o que existe, quando usar e por quê. Escrito a
partir do código, não de um mockup, então cada regra aqui aponta para onde ela
mora.

Escopo: as telas do app (grupo de rotas `(app)`), header, bottom nav e diálogos.
A landing page (`/`) segue uma direção própria, editorial e 3D, documentada em
`docs/superpowers/specs/2026-07-23-lp-3d-editorial-dark-design.md`.

Configuração fora do repo, acesso, cobrança e o atalho do iOS estão em
`docs/CEREBRO.md`. Este arquivo não cobre isso.

## 1. Fundamentos

**Preto e branco.** Uma paleta só, declarada em `:root` (`src/app/globals.css`).
Não existe tema claro. `src/lib/theme.tsx` ainda põe a classe `dark` no
`<html>`, mas só porque variantes `dark:` de componentes shadcn a consultam: a
paleta não depende dela. Não adicione variantes `dark:` novas.

**O branco é o acento.** `primary` é `#ffffff`. Ele marca o app, o progresso e o
estado ativo. Cor de verdade só entra onde tem função: vermelho para erro, ação
destrutiva e queda, âmbar para aviso.

**Superfície lisa.** Sem sombra, sem brilho e sem borda decorativa. Um card se
separa do fundo só pelo tom (`bg-card` sobre `bg-background`). Borda visível é
exceção com função: fio divisor (`border-t` de rodapé), trilha de barra, campo
de formulário, estado selecionado, tracejado de "adicionar", ação destrutiva.

**Mobile primeiro e único.** O shell tem `max-w-[430px]` centralizado
(`src/app/(app)/layout.tsx`). Não há layout de desktop: em telas largas o app
aparece como uma coluna de celular. Não invente breakpoints.

**Altura travada.** O shell usa `h-svh`, não `h-dvh`. A altura dinâmica
recalcula ao vivo quando a barra do Safari aparece e desaparece durante a
rolagem, o que abria vão no topo e cortava o nav embaixo.

## 2. Cor

Tokens em `src/app/globals.css`, bloco `:root`. Use sempre o token semântico do
Tailwind (`bg-card`, `text-muted-foreground`), nunca o hex.

| Token | Valor | Uso |
| --- | --- | --- |
| `background` | `#000000` | Fundo da tela |
| `card` / `popover` | `#121212` | Superfície de card, row solta, sheet, diálogo |
| `secondary` / `muted` / `accent` | `#1c1c1e` | Row dentro de card, sheet ou diálogo; fundo de controle |
| `foreground` | `#f5f5f5` | Texto principal |
| `muted-foreground` | `#8e8e93` | Texto secundário, ícone inativo |
| `primary` | `#ffffff` | Acento, aba ativa, dado mais recente, CTA |
| `primary-foreground` | `#000000` | Texto sobre `primary` |
| `border` | `#242426` | Fio divisor, trilha de barra |
| `input` | `#2c2c2e` | Borda de input |
| `success` | `#ffffff` | Tendência subindo (mesmo branco, o ícone carrega o sinal) |
| `destructive` | `#f87171` | Erro, ação destrutiva, tendência em queda |
| `warning` | `#f59e0b` | Aviso de trial, qualidade razoável |
| `info` | `#8e8e93` | Sem uso próprio hoje |
| `ring` | `#ffffff` | Anel de foco |

Contraste: `muted-foreground` dá cerca de 5,7:1 sobre `card` e 5,2:1 sobre
`secondary`. Ele é o piso: não aplique opacidade em texto cinza
(`text-muted-foreground/70` cai abaixo de AA).

### Aninhamento de superfícies

Sem sombra, o que separa as camadas é o tom, então a ordem importa:

| Onde | Classe |
| --- | --- |
| Direto no fundo da tela | `bg-card` |
| Dentro de card, sheet ou diálogo | `bg-secondary` |
| Badge ou pill dentro de uma row `bg-secondary` | `bg-foreground/10`, sempre com `text-foreground` (cinza ali dá 3,9:1) |
| Campo pequeno dentro de uma row `bg-secondary` | `bg-background` com `border-input` |

Nunca `bg-background` como row dentro de card: vira um buraco preto.

### Sem cor por categoria

Grupamento muscular é um badge neutro com o nome escrito
(`src/components/treino/grupo-muscular-select.tsx`). Antes havia quatro
famílias de cor por região do corpo; saíram com o lime. Se um dia o usuário
precisar comparar categorias batendo o olho, resolva primeiro com `primary`
mais neutros e ordem, e só depois pense em cor.

## 3. Tipografia

Fonte única: Satoshi, via `--font-satoshi` (`src/app/layout.tsx`). Sem fonte de
display separada.

A escala mora em `src/components/ui/typography.tsx` e é a única fonte de
verdade. Não escreva `text-lg font-bold` solto quando existe um componente para
aquele nível.

| Componente | Tamanho e peso | Uso |
| --- | --- | --- |
| `TypographyH1` | 22px, extrabold, tracking-tight | Saudação do header, nome do treino de hoje |
| `TypographyH2` | 18px, extrabold | Título de tela |
| `TypographyH3` | 17px, bold | Título de header com voltar |
| `TypographyH4` | 15px, bold | Nome de exercício em row, título de card vazio |
| `TypographySectionTitle` | 15px, bold, `<h2>` | Título de seção da página, acima de uma lista |
| `TypographyP` | 15px, leading-relaxed | Texto corrido |
| `TypographyMuted` | 13px, muted | Texto de apoio, legenda, rodapé de card |
| `TypographyEyebrow` | 11px, bold, uppercase, muted | Rótulo no topo de um card |

`SectionTitle` e `Eyebrow` são níveis diferentes e não intercambiáveis: título de
seção da página em caixa normal e cor cheia, rótulo dentro de card em versalete
e muted. Enquanto os dois usavam o mesmo estilo, não se distinguia o que estava
dentro do quê.

Números grandes de destaque (carga, total de séries) fogem da escala de
propósito: `text-2xl font-bold tabular-nums`, alinhados à direita no topo do
card. Ver `treino-de-hoje-card.tsx` e `volume-series-por-grupo-card.tsx`.

Regras:

- Todo número que muda (carga, reps, contagem, cronômetro) leva `tabular-nums`,
  senão a largura dança a cada render.
- `truncate` nunca junto de `leading-none`. O `truncate` liga
  `overflow: hidden` e com `line-height: 1` a caixa da linha tem a altura exata
  da fonte, então o descendente do "g" é cortado. Use `leading-tight`.

## 4. Espaçamento e layout

Múltiplos de 4px, via escala do Tailwind. Os valores que já são convenção:

| Contexto | Valor |
| --- | --- |
| Gutter horizontal da tela | `px-5` |
| Header | `pt-5 pb-3.5` |
| Entre cards e seções da tela | `gap-5` |
| Altura da bottom nav | `--rg-bottom-nav-h` |
| Entre rows de uma lista | `gap-2.5` |
| Padding interno de card | `p-4` |
| Padding interno de row | `px-4 py-3.5` |
| Blocos dentro de um card | `gap-2.5` a `gap-3.5` |
| Respiro do topo do scroll | `pt-2` |

Estrutura de tela:

```
AppHeader        flex-none
<main>           flex-1, min-h-0, overflow-y-auto, px-5 pt-2 pb-6
BottomNav        flex-none, full-bleed
```

O nav fica no fluxo normal e reserva a própria linha, não flutua por cima. Foi
testado em aparelho: nav flutuante deixava a área de rolagem curta demais e
escondia permanentemente o fim das listas.

## 5. Raio

Base `--radius: 0.75rem`, com a escala derivada no `@theme` do `globals.css`.
Na prática:

| Elemento | Classe |
| --- | --- |
| Card de conteúdo, diálogo, topo de sheet | `rounded-3xl` |
| Row de lista, row de edição, input, select | `rounded-2xl` |
| Botão (todas as variantes e tamanhos) | `rounded-full` |
| Badge, pill, toast, avatar | `rounded-full` |

O `Button` já nasce em pílula: não passe `rounded-*` no `className` dele.

## 6. Elevação

Não existe. Nenhuma sombra, nenhum brilho, nenhuma classe `shadow-*` no app.
Hierarquia vem de tom (ver "Aninhamento de superfícies"), tamanho e espaço.

`SoftCard` (`src/components/ui/soft-card.tsx`) encapsula superfície mais raio
(`rounded-3xl bg-card`). O nome ficou da linguagem antiga; prefira ele a
remontar a dupla na mão.

O diálogo mantém `ring-1 ring-foreground/10`: é o fio que o separa do overlay
escuro, não decoração.

## 7. Movimento

Durações e curvas em uso:

| Animação | Duração | Onde |
| --- | --- | --- |
| Crescimento das barras de volume | 380ms, `cubic-bezier(0.22, 1, 0.36, 1)` | `.rg-bar-grow` |
| Cascata entre barras | 40ms por linha | `volume-series-por-grupo-card.tsx` |
| Toast | 1,8s total, entra em 12% | `.rg-toast` |
| Feedback de toque | imediato, `active:opacity-70` ou `active:opacity-80` | rows, links, badge |
| Entrada de tela e de conteúdo | 200ms, fade + 4px de deslize (`duration-200 animate-in fade-in slide-in-from-bottom-1`) | `(app)/template.tsx` (troca de aba), exercício aberto em Hoje, treino do dia em Meu Treino, lista por treino em Progresso |
| Indicador da aba ativa | 300ms, `transition-transform` | `bottom-nav.tsx`, um elemento só que desliza |
| Bolinha de série ao encher | 300ms, curva com leve ultrapassagem | `series-dots.tsx`. É `transition`, não `animation`, para não disparar no carregamento |
| Barra do treino ao mudar a contagem | 300ms, `scaleX` | `treino-de-hoje-card.tsx` |

Regras:

- Anime `transform` e `opacity`. Nunca `width`, `height`, `top` ou `left`:
  entram em layout e forçam reflow a cada frame. A barra de volume cresce com
  `scaleX` e `transform-origin: left` por isso.
- Animação com atraso em cascata precisa de `animation-fill-mode: backwards`,
  senão o elemento aparece no estado final e só depois começa a animar.
- Toda animação declarada em CSS ganha um bloco
  `@media (prefers-reduced-motion: reduce)` que a desliga.
- Feedback de toque é opacidade, não transform que mexa no layout ao redor.

## 8. Componentes

### Superfícies

- **`SoftCard`**: card padrão. Aceita `as="div" | "section" | "button"`.
- **`ExercicioRow`**: row navegável. `bg-card`, `rounded-2xl`,
  `px-4 py-3.5`, nome em `TypographyH4` mais legenda em `TypographyMuted`,
  ícone de tendência mais `ChevronRight` à direita. É o padrão para qualquer
  lista que leve a um detalhe.

### Controles

- **`Button`** (`src/components/ui/button.tsx`): base do shadcn com variantes
  `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`. CTA de tela
  usa `default` com `h-[52px] w-full text-[15px] font-bold`.
- **`BlurCommitInput`**: input que só comita no blur. Padrão para edição inline
  em lista, evita salvar a cada tecla.
- **`GrupoMuscularSelect`**: badge neutro com `ChevronDown` que na verdade é
  um `<select>` nativo invisível posicionado por cima. No iPhone isso abre o
  picker nativo do iOS, melhor que qualquer dropdown desenhado à mão. O badge
  não pode ser o próprio `<select>` porque o Chrome dimensiona select pela opção
  mais larga, e o badge precisa ter a largura do rótulo atual. O select usa
  `-inset-y-2` para o alvo de toque chegar a 44px sem inflar o visual de 28px.
- **`ToastPill`**: pill fixa centralizada, `bg-foreground` com `text-background`,
  posicionada em `calc(var(--rg-bottom-nav-h) + 1rem)`. Some sozinha em 1,8s.

### Navegação

- **`AppHeader`**: três variantes, `dashboard` (saudação mais avatar mais botão
  do atalho no iOS), `title`, `back`.
- **`BottomNav`**: full-bleed, `border-t border-border bg-background`,
  `paddingBottom: env(safe-area-inset-bottom)` e `min-height` vindo de
  `--rg-bottom-nav-h`. Três abas (Hoje, Meu Treino, Progresso), ícone mais rótulo de 10px bold. Aba ativa em
  `text-primary` mais fio de 2px encostado na borda de cima e `aria-current="page"`,
  inativa em `text-muted-foreground`. Sem pill e sem fundo. Comportamentos
  embutidos: Hoje (`/dashboard`) sempre recarrega via `window.location` para garantir dado
  fresco, tocar na aba já ativa rebusca os dados, e `/exercicio/[id]` conta como
  aba Progresso via `extraPrefix`.

`--rg-bottom-nav-h` (em `globals.css`) é a fonte de verdade da altura do nav.
Quem precisa se posicionar acima dele usa a variável, nunca um offset cravado.

## 9. Dados numéricos e gráficos

- **Bolinhas de série** (`src/components/hoje/series-dots.tsx`): uma por série
  prescrita, cheia quando feita, com bolinha extra para série além da meta. São
  indicador, não botão: o número vai em texto só para leitor de tela e a edição
  da série fica nas pílulas de 44px do exercício aberto.
- **Barras horizontais de ranking**
  (`src/components/dashboard/volume-series-por-grupo-card.tsx`): comparação
  entre categorias. Ordenadas desc, valor sempre escrito ao lado do rótulo,
  comprimento proporcional ao líder, piso de 6% para que o menor valor ainda
  leia como barra. Líder em `bg-primary`, resto em
  `bg-primary/30` sobre trilha `bg-border`. Barra é `aria-hidden`, porque o
  rótulo e o número já são texto.

Escolha do tipo: tendência no tempo é linha, comparação entre categorias é barra
horizontal ordenada. Sem pizza.

Regras de gráfico neste app:

- Valor exato sempre visível como texto. Não existe tooltip de hover num app de
  celular, e no meio da série o usuário não vai tocar em cada ponto.
- A trilha e o fio divisor ficam em `border`, contraste baixo de propósito, para
  não competirem com o dado.
- Estado vazio é texto explicando, nunca eixo vazio ou gráfico em branco.
- Um ponto só não é gráfico. Considere escrever o valor em vez de desenhar.

## 10. Acessibilidade

- Alvo de toque mínimo de 44px. Quando o visual é menor, estique a área com
  `-inset-*` num overlay ou padding invisível, não aumente o desenho.
- Botão só de ícone leva `aria-label`. Ver o handle de arrastar em
  `treino-exercicio-row.tsx` e o botão de apagar em `treino-dia-card.tsx`.
- Cor nunca é o único sinal. Tendência tem ícone além da cor, grupamento tem o
  nome escrito, ranking tem número mais comprimento.
- Decoração que duplica texto vai com `aria-hidden` para o leitor de tela não
  falar duas vezes.
- `prefers-reduced-motion` desliga animação, e `scroll-behavior: smooth` já cai
  para `auto` nesse modo.
- Foco visível vem do `ring` branco. `Button` e `Input` do shadcn trazem o
  próprio anel (`focus-visible:ring-3 ring-ring/50`); a regra global
  `input:focus-visible` em `globals.css` cobre os inputs crus. Não remova
  `focus-visible` nem zere com `ring-0`.

## 11. Anti-padrões

Todos já aconteceram neste código, e cada um custou uma correção:

| Não faça | Por quê |
| --- | --- |
| `truncate` com `leading-none` | Corta o descendente de g, p, q, y |
| Animar `width` para crescer barra | Reflow por frame. Use `scaleX` |
| Sombra, brilho ou `drop-shadow` em qualquer superfície | A linguagem é lisa. Hierarquia vem de tom |
| Borda decorativa em card, pill ou badge | Borda só com função: divisor, campo, selecionado, destrutivo |
| `bg-background` como row dentro de card | Vira buraco preto. Use `bg-secondary` |
| Pill `bg-secondary` dentro de row `bg-secondary` | Some. Use `bg-foreground/10` |
| Opacidade em texto cinza (`text-muted-foreground/70`) | Cai abaixo de 4,5:1 |
| `rounded-*` no `className` de um `Button` | Quebra a pílula |
| `h-dvh` no shell | Oscila com a barra do Safari, abre vão e corta o nav |
| Nav flutuante por cima do conteúdo | Encurta a área de rolagem e esconde o fim das listas |
| Uma cor por categoria | Vira confete num app preto e branco. Use nome escrito e ordem |
| Hex solto no componente | Quebra o tema. Use token semântico |
| Escrever `text-lg font-bold` no lugar de um `Typography*` | A escala deixa de ser fonte de verdade |
| Glifo de texto como ícone (`✕`, `←`) | Depende de fonte do sistema e não aceita token de cor nem tamanho. Use Lucide |
| Offset cravado para se posicionar perto do nav | Vira número mágico na primeira mudança do nav. Use `--rg-bottom-nav-h` |
| Repetir o mesmo item em dois blocos vizinhos | Lê como bug, não como destaque. Ou filtra da lista, ou tira o card |

## 12. Avaliação do dashboard, 28/07/2026

Registro histórico. Em 14/12/2026 o Dashboard e a aba Registro foram fundidos
na tela Hoje (`docs/superpowers/specs/2026-12-14-hoje-e-progresso-design.md`):
o card "Em foco", o `ExercicioGrid` e o `Sparkline` citados abaixo não existem
mais. O exercício aberto para registro ocupa o papel do card em foco.

Os cinco pontos levantados e como cada um foi resolvido:

1. **Exercício em foco duplicado.** O card EM FOCO e a primeira row da lista
   mostravam o mesmo exercício, um embaixo do outro. O exercício em foco agora
   sai da lista, e o título dela vira "Resto do treino" enquanto o card está
   presente, para a lista não mentir sobre o que contém. Quando não há exercício
   em foco (treino do dia fechado), o título volta a ser "Exercícios de hoje" e
   a lista mostra tudo. `ExercicioGrid` devolve `null` com lista vazia, caso do
   treino de um exercício só.
2. **Card TREINO DE HOJE sem função.** Ganhou o progresso do dia no lugar que
   era do CTA: contagem `feitas/total` de séries à direita e barra fina embaixo.
   O dado vem de `progressoHoje` no `DashboardVM`, contado por exercício com
   teto na meta dele, senão quem faz 5 séries num exercício de 3 estouraria a
   barra com metade do treino intocada.
3. **Hierarquia achatada.** Criado `TypographySectionTitle`, 15px bold em caixa
   normal, para título de seção de página. Aplicado no dashboard, na lista de
   exercícios e no detalhe do exercício. `TypographyEyebrow` passou a ser
   exclusivamente rótulo dentro de card.
4. **Aba ativa só por cor.** Fio de 2px em `primary` encostado na borda de cima
   da aba ativa, mais `aria-current="page"`. Não é o pill de volta: o `py-2` do
   grid virou `pb-2` para o indicador poder encostar na borda do nav.
5. **Offset mágico do toast.** `--rg-bottom-nav-h` no `globals.css` virou a
   fonte de verdade da altura do nav. O nav aplica como `min-height` e o toast
   se posiciona em `calc(var(--rg-bottom-nav-h) + 1rem)`.

Também nesta rodada: o `✕` de texto do botão de remover virou `X` do Lucide.
A seta `←` de voltar do `AppHeader`, que tinha sobrado como dívida, virou ícone
na troca para preto e branco (14/12/2026).
