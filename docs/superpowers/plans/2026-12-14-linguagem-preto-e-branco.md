# Linguagem visual preto e branco: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a linguagem visual do TapGym de soft UI escuro com lime para preto e branco liso e arredondado, em todo o site.

**Architecture:** Primeiro a base (tokens em `globals.css`, `SoftCard`, `Button`, folha e diálogo), que todas as telas herdam. Depois uma passada por grupo de telas acertando o que token não alcança. Por fim landing e documentação.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind v4, base-ui, shadcn, recharts, three.js.

**Spec:** `docs/superpowers/specs/2026-12-14-linguagem-preto-e-branco-design.md`. Ler inteiro antes de começar: as tabelas de tokens e de raio e a lista "O que a passada por tela precisa acertar" são a referência de cada tarefa e não são repetidas aqui.

## Global Constraints

- Não há suíte de testes. O "teste" de cada tarefa é um `grep` que precisa voltar vazio mais `npm run lint` e `npx tsc --noEmit` limpos. `npm run build` roda na Tarefa 1 e na Tarefa 8, sem dev server de pé.
- Ler o guia relevante em `node_modules/next/dist/docs/` antes de escrever código de framework (`AGENTS.md`).
- Sem hex solto em componente: sempre token semântico (`bg-card`, `text-muted-foreground`). Hex só em `globals.css` e nos dois arquivos de `marketing/three/`.
- Não mudar estrutura nem conteúdo de tela, fonte, escala de `typography.tsx`, nem nada de acesso, cobrança, API do atalho ou banco.
- Continuam valendo: `h-svh` no shell, alvo de toque de 44px, `tabular-nums` em número que muda, animar só `transform` e `opacity`, `truncate` nunca com `leading-none`, sem travessão em texto de tela.
- Aninhamento: superfície direto no fundo é `bg-card`; row dentro de card, folha ou diálogo é `bg-secondary`.
- Commit só com o OK do dono. A árvore tem mudanças anteriores não commitadas (limpeza de código morto e comentários): pedir ao dono para commitá-las antes da Tarefa 1, para o diff do redesign sair limpo.

## Review Focus

1. **Cinza ilegível:** texto `muted-foreground` em cima de `bg-secondary` (row dentro de card) tem que manter 4,5:1. `#8e8e93` sobre `#1c1c1e` dá cerca de 5:1; qualquer opacidade aplicada a esse texto reprova. Verificado pelo grep de opacidade na Tarefa 8.
2. **Alvo de toque encolhido:** botões que perderam `rounded-xl` do `className` não podem ter perdido junto a altura (`h-11` ou mais). Verificado na Tarefa 1, passo 6.
3. **Foco invisível:** tabular por `/login`, `/assinar` e pelos inputs do Treino tem que mostrar anel branco em todo campo e botão. Verificado nas Tarefas 4 e 6.
4. **Emenda na landing:** o canvas 3D tem que ter exatamente o preto da página, sem retângulo visível. Verificado na Tarefa 7.
5. **Resto da linguagem antiga:** qualquer lime, sombra dupla, brilho ou cor de região que sobrar. Verificado pelo grep final da Tarefa 8.

---

### Task 1: Base (tokens, superfícies, botão, folha, diálogo)

**Files:**
- Modify: `src/app/globals.css`, `src/app/layout.tsx`, `src/lib/theme.tsx`
- Modify: `src/components/ui/soft-card.tsx`, `src/components/ui/button.tsx`, `src/components/ui/sheet.tsx`, `src/components/ui/dialog.tsx`
- Modify: todo arquivo de `src` que usa `shadow-soft-*` ou passa raio próprio a um `Button`

**Interfaces:**
- Produces: tokens da tabela do spec em `:root`; `SoftCard` sem prop `elevation` (props restantes: `as`, `type`, `disabled`, `className`), com `rounded-3xl bg-card`; `Button` com `rounded-full` em todas as variantes e tamanhos.

- [ ] **Step 1:** Em `globals.css`, pôr os valores da tabela "Tokens" do spec em `:root` e apagar o bloco `.dark` e os valores claros. `--radius` e `--rg-bottom-nav-h` ficam em `:root`. Manter `@custom-variant dark`. Atualizar o comentário do bloco.
- [ ] **Step 2:** Em `globals.css`, apagar as três classes `.shadow-soft-*` e as quatro variáveis `--shadow-soft-*`. Trocar `input:focus { outline: none }` por uma regra `input:focus-visible` com anel de 2px em `var(--ring)`.
- [ ] **Step 3:** `themeColor` em `src/app/layout.tsx` vira `#000000`. Corrigir o comentário do topo de `src/lib/theme.tsx` (não existe mais tema claro de fallback; a classe `dark` fica pelas variantes `dark:` do shadcn).
- [ ] **Step 4:** `SoftCard`: remover a prop `elevation` e as classes de sombra, raio `rounded-3xl`. Nenhum dos 11 importadores passa `elevation`.
- [ ] **Step 5:** `Button`: `rounded-lg` da base vira `rounded-full`, e os raios próprios de `xs`, `sm`, `icon-xs`, `icon-sm` saem. `sheet.tsx`: tirar `shadow-lg`. `dialog.tsx`: popup `rounded-3xl`, mantendo `ring-1 ring-foreground/10` e o rodapé.
- [ ] **Step 6:** Varredura. Remover todo uso de `shadow-soft-*` e os comentários que só explicam a sombra. Em toda chamada de `<Button>` com `rounded-xl` ou `rounded-2xl` no `className`, tirar só essa classe, conferindo que a altura (`h-11`, `h-[52px]`, `h-[60px]`) ficou.
- [ ] **Step 7: Verificar**

Run: `grep -rn "shadow-soft\|\.dark {\|elevation=" src` e `grep -rnE "<Button[^>]*rounded-(xl|2xl|lg)" src`
Expected: os dois vazios.
Run: `npm run lint && npx tsc --noEmit && npm run build`
Expected: os três limpos.

- [ ] **Step 8:** Commit (com OK do dono): `Troca a base visual para preto e branco liso.`

### Task 2: Registro

**Files:**
- Modify: `src/app/(app)/registro/page.tsx`, `src/components/registro/*.tsx`

- [ ] **Step 1:** `page.tsx`: `pt-6` do `<main>` vira `pt-2`. Badges do topo sem `appearance="stroke"` (superfície lisa). Pílulas de "Séries de hoje" sem `border`, em `bg-card`. Banner de progressão sem `border-success/30`, em `bg-secondary text-foreground`. O `border-t` do rodapé fica.
- [ ] **Step 2:** `carga-card.tsx`: resolver a variante `dark:` para o valor escuro e tirar `focus-visible:ring-0`. `reps-card.tsx` e `qualidade-picker.tsx`: `text-muted-foreground/70` vira `text-muted-foreground`.
- [ ] **Step 3:** Raio pela tabela do spec nos demais componentes da pasta (`editar-serie-dialog`, `variacao-do-dia-control`, `exercicio-tabs`): input, select e row de edição em `rounded-2xl`; row dentro de diálogo em `bg-secondary`.
- [ ] **Step 4: Verificar**

Run: `grep -rnE "border-success|appearance=\"stroke\"|muted-foreground/|ring-0|dark:" "src/app/(app)/registro" src/components/registro`
Expected: vazio.
Run: `npm run lint && npx tsc --noEmit`

- [ ] **Step 5:** Commit: `Passa o Registro para a linguagem preto e branco.`

### Task 3: Dashboard e header

**Files:**
- Modify: `src/app/(app)/dashboard/page.tsx`, `src/components/dashboard/*.tsx`, `src/components/ui/sparkline.tsx`, `src/components/layout/app-header.tsx`, `src/components/layout/bottom-nav.tsx`

**Interfaces:**
- Produces: `Sparkline` sem a prop `glow` (remover a prop, as camadas desfocadas e o uso em `exercicio-em-foco-card.tsx`).

- [ ] **Step 1:** `page.tsx`: `pt-6` vira `pt-2`, comentário da sombra sai.
- [ ] **Step 2:** `Sparkline` sem `glow`. `volume-series-por-grupo-card.tsx`: tirar o `shadow-[...]` da barra líder; o resto da lógica de cores fica.
- [ ] **Step 3:** `exercicio-row.tsx` e `exercicio-mais-evoluido-card.tsx`: `text-muted-foreground/60|70` vira cheio; tendência subindo em `text-foreground` com o ícone; delta negativo e estagnada seguem em `text-destructive`.
- [ ] **Step 4:** `app-header.tsx`: as duas `←` viram `ArrowLeft` do Lucide, mesmo tamanho de alvo. `bottom-nav.tsx`: só conferir que o fio e `aria-current` seguem (herdam o branco pelo token).
- [ ] **Step 5: Verificar**

Run: `grep -rnE "glow|shadow-\[|muted-foreground/|←" src/components/dashboard src/components/ui/sparkline.tsx src/components/layout/app-header.tsx "src/app/(app)/dashboard"`
Expected: vazio.
Run: `npm run lint && npx tsc --noEmit`

- [ ] **Step 6:** Commit: `Passa o Dashboard para a linguagem preto e branco.`

### Task 4: Meu Treino

**Files:**
- Modify: `src/app/(app)/treino/page.tsx`, `src/components/treino/*.tsx`, `src/lib/grupos-musculares.ts`

- [ ] **Step 1:** `page.tsx`: `pt-6` vira `pt-2`.
- [ ] **Step 2:** `grupo-muscular-select.tsx`: apagar o mapa das quatro famílias de cor; badge único `bg-secondary text-foreground`. Apagar `REGIAO_GRUPO_MUSCULAR` (e o tipo de região) de `grupos-musculares.ts` se nada mais usar.
- [ ] **Step 3:** `treino-dia-card.tsx`: `✕` vira `X` do Lucide com `aria-label`; resolver `dark:`; tirar `focus-visible:ring-0`. `treino-exercicio-row.tsx`: `bg-background` vira `bg-secondary`; resolver `dark:`; tirar `focus-visible:ring-0`.
- [ ] **Step 4:** Raio pela tabela do spec no resto da pasta (`variacao-control`, `variacao-nome-dialog`, `adicionar-exercicio-dialog`, `remover-exercicio-dialog`, `descanso-select`, `semana-card`, `sortable-treino-exercicio-row`).
- [ ] **Step 5: Verificar**

Run: `grep -rnE "sky-|violet-|orange-|rose-|REGIAO_GRUPO|✕\s*$|ring-0|dark:|bg-background" src/components/treino src/lib/grupos-musculares.ts`
Expected: vazio (o `✕` citado em comentário de `variacao-control.tsx` pode ficar; reescrever o comentário se o grep pegar).
Run: `npm run lint && npx tsc --noEmit`
Manual (Review Focus 3): com `npm run dev`, tabular pelos inputs do Treino mostra anel branco. Atrás de login: se o executor não tiver sessão, deixar anotado para o dono.

- [ ] **Step 6:** Commit: `Passa o Meu Treino para a linguagem preto e branco.`

### Task 5: Histórico e detalhe do exercício

**Files:**
- Modify: `src/app/(app)/exercicios/page.tsx`, `src/app/(app)/exercicio/[id]/page.tsx`

- [ ] **Step 1:** Nas duas páginas, `pt-6` vira `pt-2`.
- [ ] **Step 2:** Gráfico: tirar os dois `drop-shadow`. Linha de carga segue em `var(--primary)`; linha de reps em `var(--muted-foreground)`, tracejada como já é. Na legenda, o marcador de Reps vira anel vazado (`border-2 border-muted-foreground bg-transparent`) no lugar de `bg-info`.
- [ ] **Step 3:** Raio pela tabela do spec nas rows e cards das duas páginas.
- [ ] **Step 4: Verificar**

Run: `grep -rnE "drop-shadow|bg-info|var\(--info\)" "src/app/(app)"`
Expected: vazio.
Run: `npm run lint && npx tsc --noEmit`

- [ ] **Step 5:** Commit: `Passa o Histórico para a linguagem preto e branco.`

### Task 6: Folhas, diálogos e telas fora do app

**Files:**
- Modify: `src/components/layout/account-sheet.tsx`, `avisos-sheet.tsx`, `shortcut-dialog.tsx`
- Modify: `src/app/assinar/page.tsx`, `src/app/login/page.tsx`, `src/components/auth/*.tsx`, `src/lib/legal/markdown.tsx`

- [ ] **Step 1:** Nas duas folhas e no diálogo do atalho: row interna em `bg-secondary` (em `avisos-sheet.tsx` hoje é `bg-background`), raio pela tabela.
- [ ] **Step 2:** `assinar/page.tsx`: `✓` de texto vira `Check` do Lucide com `aria-hidden`; card em `rounded-3xl`.
- [ ] **Step 3:** `markdown.tsx`: links com `underline underline-offset-4` permanente, não só no hover.
- [ ] **Step 4: Verificar**

Run: `grep -rnE "✓|bg-background" src/app/assinar src/components/layout/avisos-sheet.tsx` e `grep -n "hover:underline" src/lib/legal/markdown.tsx`
Expected: vazios.
Run: `npm run lint && npx tsc --noEmit`
Manual (Review Focus 3): com `npm run dev`, abrir `/login`, `/privacidade` e `/termos` (não exigem sessão): fundo preto, botão em pílula, links sublinhados, Tab mostra anel branco.

- [ ] **Step 5:** Commit: `Passa folhas, login e assinatura para a linguagem preto e branco.`

### Task 7: Landing

**Files:**
- Modify: `src/components/marketing/three/scene.ts`, `src/components/marketing/three/screen-texture.ts`, `src/app/page.tsx`

- [ ] **Step 1:** Trocar todos os hex dos dois arquivos de `three/` pelo mapa da seção "Landing" do spec, inclusive fundo e névoa da cena.
- [ ] **Step 2:** `page.tsx`: `✓` de texto vira `Check` do Lucide. Não mexer em layout, raio dos CTAs nem animação.
- [ ] **Step 3: Verificar**

Run: `grep -rniE "d6ff3f|08090b|0a0b0d|111317|16181c|ededed|8a8f94|✓" src/components/marketing src/app/page.tsx`
Expected: vazio.
Manual (Review Focus 4): com `npm run dev`, abrir `/` em janela larga: sem lime, sem retângulo visível entre o canvas e a página, a telinha do celular 3D em preto e branco.
Run: `npm run lint && npx tsc --noEmit`

- [ ] **Step 4:** Commit: `Tira o lime da landing.`

### Task 8: Documentação e verificação final

**Files:**
- Modify: `docs/DESIGN-SYSTEM.md`, `docs/CEREBRO.md`

- [ ] **Step 1:** `DESIGN-SYSTEM.md`: reescrever as seções 1, 2, 5 e 6 a partir do spec e do código final; corrigir menções a sombra, `elevation`, brilho, lime e cor por região nas seções 4, 7, 8, 9, 10 e 11. Tirar da 11 os anti-padrões que deixaram de existir e a dívida da seta do header.
- [ ] **Step 2:** `CEREBRO.md` seção 10: trocar a linha de soft UI pela de superfície lisa, e tirar das dívidas da seção 11 o que este trabalho fechou (foco de input, cinza translúcido, glifos).
- [ ] **Step 3: Verificação final (Review Focus 1 e 5)**

Run: `grep -rniE "shadow-soft|d6ff3f|drop-shadow|muted-foreground/[0-9]|sky-|violet-|rose-|orange-|glow" src`
Expected: vazio.
Run: `grep -rnE "←|✕|✓" src --include=*.tsx`
Expected: só o texto do toast "Série salva ✓" em `registro/page.tsx` (fora do escopo) e comentários.
Run: `npm run lint && npx tsc --noEmit && npm run build`
Expected: os três limpos.

- [ ] **Step 4:** Entregar ao dono a conferência em aparelho, que o executor não consegue fazer (telas atrás de login Google): Dashboard, Registro (salvar uma série), Meu Treino (editar nome e reordenar), Histórico e detalhe com gráfico, folha da conta, avisos, diálogo do atalho.
- [ ] **Step 5:** Commit: `Atualiza o design system para a linguagem preto e branco.`
