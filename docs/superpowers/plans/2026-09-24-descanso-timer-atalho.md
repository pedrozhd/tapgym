# Timer de descanso (ficha + atalho) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pessoa define um descanso por exercício na ficha, e o atalho do
iPhone inicia o timer do relógio com esse valor depois de registrar a série.

**Architecture:** Uma coluna nullable em `treino_exercicios` (prescrição mora
lá, junto de `num_series` / `rep_min` / `rep_max`), exposta como chave a mais
em cada item de `exercicios` no `GET /api/hoje`, e editada por chips de preset
na row de Meu Treino. O campo é aditivo: o atalho instalado não o lê e ignora,
então as fases 1 e 2 são independentes.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind v4,
Supabase (Postgres + RLS), migrations SQL aplicadas à mão.

**Spec:** `docs/superpowers/specs/2026-09-24-descanso-timer-atalho-design.md`

## Este projeto não tem suíte de testes

`AGENTS.md` e `docs/CEREBRO.md` §14 são explícitos: a verificação é
`npm run lint`, `npx tsc --noEmit` e `npm run build`, mais verificação manual.
**Não crie framework de teste para executar este plano** — isso é decisão de
arquitetura fora deste escopo (há uma discussão em aberto sobre testes de
contrato para as rotas do atalho, que é outro trabalho). Cada tarefa troca o
ciclo red-green por: implementar → os três comandos → uma verificação manual
concreta → commit.

## Global Constraints

Valores copiados da spec. Valem para toda tarefa.

- A coluna mora em `treino_exercicios`, **nunca** em `exercicios`.
- `null` é o desligado. **Nunca `0`**: `0` passa no "tem algum valor" do
  Atalhos e dispara um timer de zero segundo.
- Sem `default` no banco. Linhas existentes nascem `null`.
- Faixa aceita pelo banco: `between 10 and 600` (segundos).
- Presets gravados: `null`, `45`, `60`, `90`, `120`, `180`. Os rótulos `2min`
  e `3min` são de tela; a coluna guarda segundos.
- O payload de `/api/hoje` é aditivo: nunca renomeie nem remova chave
  existente. Atalho instalado não atualiza sozinho (CEREBRO §7).
- Alvo de toque mínimo 44px (`min-h-11`), dark-only.
- Antes de cada commit: `npm run lint`, `npx tsc --noEmit`, `npm run build`.
- **Não rode `npm run build` com o dev server de pé** — os dois disputam
  `.next` (CEREBRO §14).
- A migração é aplicada à mão no SQL editor do Supabase, **antes** do deploy.

## Review Focus

Classes de entrada que a spec implica e que nenhuma verificação automática
deste projeto pega. Cada uma tem um passo na tarefa dona.

1. **`0` gravado em vez de `null`.** Se o chip "Nenhum" mandar `0`, o atalho
   dispara um timer de zero segundo. Tarefa 4, passo 6.
2. **Valor fora dos presets vindo do banco** (ex.: `75`, escrito pelo SQL
   editor). Tem que aparecer como chip ativo extra, não sumir — sumir faz a
   pessoa ler "Nenhum" com o timer ligado. Tarefa 4, passo 7.
3. **Exercício compartilhado entre dois treinos.** Mudar o descanso num treino
   não pode mudar no outro. Um `.eq("exercicio_id", ...)` no lugar de
   `.eq("id", ...)` causaria exatamente isso. Tarefa 3, passo 5.
4. **Atalho antigo contra API nova.** A chave a mais não pode quebrar o
   `Escolher da Lista` / `Obter Valor` já instalado. Tarefa 2, passo 6.
5. **Valor fora da faixa** (`5`, `900`). O `check` do banco tem que recusar,
   porque a UI não é a única porta de entrada. Tarefa 1, passo 4.

---

### Task 1: Coluna, tipos e fixtures

**Files:**
- Create: `supabase/migrations/0022_treino_exercicio_descanso.sql`
- Modify: `supabase/schema.sql` (bloco `create table ... treino_exercicios`)
- Modify: `src/lib/types.ts:39-48` (interface `TreinoExercicio`)
- Modify: `src/lib/mock-data.ts:44-54` (9 literais de `TreinoExercicio`)

**Interfaces:**
- Consumes: nada.
- Produces: `TreinoExercicio.descanso_segundos: number | null`, lido pelas
  Tarefas 2, 3 e 4. E `PrescricaoPatch`, consumido na Tarefa 3.

- [ ] **Step 1: Escrever a migração**

Criar `supabase/migrations/0022_treino_exercicio_descanso.sql`:

```sql
-- Descanso entre séries. Prescrição por exercício NA FICHA, não no exercício:
-- o mesmo movimento pode descansar 90s no dia de hipertrofia e 3min no pesado.
--
-- Nullable e sem default de propósito: null = sem timer, e as linhas que já
-- existem nascem null para ninguém ganhar timer que não pediu. Nunca use 0
-- como "desligado": o app Atalhos ramifica em "tem algum valor", e 0 tem valor.
--
-- Ver docs/superpowers/specs/2026-09-24-descanso-timer-atalho-design.md
alter table public.treino_exercicios
  add column if not exists descanso_segundos integer;

-- Idempotente no retry do deploy, no mesmo espírito de 0016 / 0017.
alter table public.treino_exercicios
  drop constraint if exists treino_exercicios_descanso_segundos_check;

alter table public.treino_exercicios
  add constraint treino_exercicios_descanso_segundos_check
    check (descanso_segundos is null or descanso_segundos between 10 and 600);
```

Não há policy nem grant novo: `treino_exercicios` tem policy `for all` por
dono do treino (`supabase/schema.sql:344`), e o grant por coluna existe só em
`profiles` (`supabase/schema.sql:449-450`).

- [ ] **Step 2: Aplicar a migração no Supabase**

Colar o conteúdo do arquivo no SQL editor do projeto e rodar.

- [ ] **Step 3: Confirmar que a coluna existe e aceita null**

No SQL editor:

```sql
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_name = 'treino_exercicios' and column_name = 'descanso_segundos';
```

Esperado: uma linha, `integer`, `is_nullable = YES`, `column_default` nulo.

- [ ] **Step 4: Confirmar que o check recusa fora da faixa (Review Focus 5)**

No SQL editor. Para pegar um id real:

```sql
select id, exercicio_id from public.treino_exercicios limit 5;
```

Com esse id:

```sql
update public.treino_exercicios set descanso_segundos = 5 where id = '<te_id>';
```

Esperado: erro `violates check constraint
"treino_exercicios_descanso_segundos_check"`. Repetir com `900`, mesmo erro.
Depois confirmar que válido passa:

```sql
update public.treino_exercicios set descanso_segundos = 90 where id = '<te_id>';
update public.treino_exercicios set descanso_segundos = null where id = '<te_id>';
```

Esperado: os dois `UPDATE 1`, sem erro.

- [ ] **Step 5: Refletir a coluna em `supabase/schema.sql`**

No bloco `create table if not exists public.treino_exercicios`, depois de
`rep_max`:

```sql
  -- null = sem timer de descanso no atalho. Ver migração 0022.
  descanso_segundos integer check (descanso_segundos is null or descanso_segundos between 10 and 600),
```

- [ ] **Step 6: Adicionar o campo ao tipo**

Em `src/lib/types.ts`, dentro de `interface TreinoExercicio`, depois de
`rep_max`:

```ts
  /** Descanso entre séries, em segundos. `null` = sem timer no atalho. */
  descanso_segundos: number | null;
```

No mesmo arquivo, logo depois da interface `TreinoExercicio`:

```ts
/**
 * Patch parcial da prescrição do exercício na ficha. Só as chaves passadas
 * são gravadas — evita a assinatura posicional de quatro números
 * intercambiáveis que existia antes.
 */
export interface PrescricaoPatch {
  num_series?: number;
  rep_min?: number;
  rep_max?: number;
  descanso_segundos?: number | null;
}
```

- [ ] **Step 7: Corrigir os fixtures**

O campo é obrigatório no tipo, então `npx tsc --noEmit` vai reclamar das 9
linhas de `src/lib/mock-data.ts:44-54`. Acrescentar `descanso_segundos: null`
em cada uma, antes de `created_at`. A primeira fica:

```ts
  { id: "te-1", treino_id: "treino-push", exercicio_id: "ex-supino", ordem: 0, num_series: 4, rep_min: 6, rep_max: 10, descanso_segundos: null, created_at: isoDaysAgo(120) },
```

- [ ] **Step 8: Verificar**

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Esperado: os três sem erro. Se o `tsc` apontar outro arquivo com literal de
`TreinoExercicio`, corrigir lá também com `descanso_segundos: null`.

- [ ] **Step 9: Commit**

```bash
git add supabase/migrations/0022_treino_exercicio_descanso.sql supabase/schema.sql src/lib/types.ts src/lib/mock-data.ts
git commit -m "Adiciona descanso por exercicio na ficha."
```

---

### Task 2: `/api/hoje` devolve o descanso

**Files:**
- Modify: `src/app/api/hoje/route.ts` (o objeto retornado pelo `.map()`, que
  hoje termina em `variacao: varNome`)

**Interfaces:**
- Consumes: `TreinoExercicio.descanso_segundos` (Tarefa 1).
- Produces: a chave `descanso_segundos: number | null` em cada item de
  `exercicios`, lida pelo atalho na Tarefa 6.

- [ ] **Step 1: Acrescentar a chave ao payload**

No objeto retornado pelo `.map()`, depois de `variacao: varNome`:

```ts
        descanso_segundos: te.descanso_segundos,
```

`te` já é o `TreinoExercicio` daquela linha da ficha. Não há consulta nova: a
coluna vem no `select("*")` de `treino_exercicios` que a rota já faz.

- [ ] **Step 2: Subir o dev server**

```bash
npm run dev
```

- [ ] **Step 3: Pegar um token de teste**

No app logado, AccountSheet → copiar o token. Ou no SQL editor:
`select api_token from public.profiles where id = '<user_id>';`

- [ ] **Step 4: Confirmar que a chave aparece como null**

Com um treino cadastrado para hoje:

```bash
curl -s "http://localhost:3000/api/hoje" -H "Authorization: Bearer <TOKEN>"
```

Esperado: cada item de `exercicios` tem `"descanso_segundos": null`, e as
chaves `id`, `nome`, `num_series`, `rep_min`, `rep_max`, `ultima_carga` e
`variacao` continuam todas lá.

- [ ] **Step 5: Confirmar que um valor gravado chega**

No SQL editor, pôr `descanso_segundos = 90` num `treino_exercicios` do treino
de hoje. Repetir o `curl` do passo 4.

Esperado: **só aquele** item passa a ter `"descanso_segundos": 90`; os outros
seguem `null`.

- [ ] **Step 6: Confirmar o atalho antigo contra a API nova (Review Focus 4)**

Com o dev server acessível pelo iPhone (ou apontando o atalho para o preview),
rodar o atalho **já instalado**, sem nenhuma alteração nele.

Esperado: o menu lista os exercícios e o registro da série grava normalmente.
A chave a mais é ignorada. Se o atalho falhar aqui, **pare**: a mudança deixou
de ser aditiva e o contrato do §7 foi quebrado.

- [ ] **Step 7: Verificar**

Derrubar o dev server primeiro (CEREBRO §14: build e dev disputam `.next`).

```bash
npm run lint
npx tsc --noEmit
npm run build
```

- [ ] **Step 8: Commit**

```bash
git add src/app/api/hoje/route.ts
git commit -m "Expoe o descanso do exercicio na rota do atalho."
```

---

### Task 3: Prescrição vira patch, sem mudar comportamento

Refactor puro: a tela fica idêntica. É tarefa própria para poder ser revisada e
aceita sem a UI nova junto.

**Files:**
- Modify: `src/lib/store.tsx:75` (assinatura) e `:269-276` (implementação)
- Modify: `src/app/(app)/treino/page.tsx:28` (destructuring) e `:105` (prop)
- Modify: `src/components/treino/treino-dia-card.tsx:35` (tipo da prop),
  `:58` (destructuring), `:177-179` (chamadas)

**Interfaces:**
- Consumes: `PrescricaoPatch` (Tarefa 1).
- Produces: `updatePrescricao(treinoExercicioId: string, patch: PrescricaoPatch) => Promise<void>`
  no store, e a prop `onPrescricaoChange` no `TreinoDiaCard`. A Tarefa 4 chama
  as duas.

- [ ] **Step 1: Trocar a assinatura no store**

Em `src/lib/store.tsx`, no tipo `AppStoreValue`, substituir a linha 75:

```ts
  updateSeriesConfig: (treinoExercicioId: string, numSeries: number, repMin: number, repMax: number) => Promise<void>;
```

por:

```ts
  /** Grava só as chaves passadas da prescrição daquela linha da ficha. */
  updatePrescricao: (treinoExercicioId: string, patch: PrescricaoPatch) => Promise<void>;
```

Importar `PrescricaoPatch` de `@/lib/types`, junto dos tipos que o arquivo já
importa de lá.

- [ ] **Step 2: Trocar a implementação**

Substituir o bloco das linhas 269-276:

```ts
      async updatePrescricao(treinoExercicioId, patch) {
        await supabase
          .from("treino_exercicios")
          .update(patch)
          .eq("id", treinoExercicioId)
          .throwOnError();
        await refresh();
      },
```

O `.eq("id", ...)` é o id da linha da ficha (`treino_exercicios.id`), **não** o
`exercicio_id`. Trocar os dois faria o descanso vazar para o mesmo exercício em
outro treino.

- [ ] **Step 3: Atualizar a página**

Em `src/app/(app)/treino/page.tsx`, trocar `updateSeriesConfig` por
`updatePrescricao` no destructuring do `useAppStore()` (linha 28), e a prop na
linha 105:

```tsx
                onPrescricaoChange={updatePrescricao}
```

- [ ] **Step 4: Atualizar o card**

Em `src/components/treino/treino-dia-card.tsx`, trocar o tipo da prop (linha
35):

```ts
  onPrescricaoChange: (treinoExercicioId: string, patch: PrescricaoPatch) => void;
```

o nome no destructuring (linha 58), e as três chamadas (linhas 177-179):

```tsx
                    onNumSeriesChange={(v) => onPrescricaoChange(te.id, { num_series: v })}
                    onRepMinChange={(v) => onPrescricaoChange(te.id, { rep_min: v })}
                    onRepMaxChange={(v) => onPrescricaoChange(te.id, { rep_max: v })}
```

Importar `PrescricaoPatch` de `@/lib/types`.

- [ ] **Step 5: Verificar que nada mudou, e o caso compartilhado (Review Focus 3)**

```bash
npm run dev
```

Em Meu Treino: editar séries, rep mínima e rep máxima de um exercício. Os três
gravam e sobrevivem a um reload — comportamento igual ao de antes.

Depois, com um exercício que apareça em dois treinos (a row mostra
"compartilhado com"), mudar `num_series` num treino e conferir no outro.

Esperado: o outro treino **não** muda. A prescrição é da linha da ficha.

- [ ] **Step 6: Verificar**

Derrubar o dev server antes do build.

```bash
npm run lint
npx tsc --noEmit
npm run build
```

Confirmar que não sobrou referência ao nome antigo:

```bash
git grep -n "updateSeriesConfig\|onSeriesConfigChange"
```

Esperado: nenhuma saída.

- [ ] **Step 7: Commit**

```bash
git add src/lib/store.tsx "src/app/(app)/treino/page.tsx" src/components/treino/treino-dia-card.tsx
git commit -m "Troca a prescricao posicional por patch."
```

---

### Task 4: Chips de descanso na row

**Files:**
- Create: `src/components/treino/descanso-chips.tsx`
- Modify: `src/components/treino/treino-exercicio-row.tsx` (props e render)
- Modify: `src/components/treino/sortable-treino-exercicio-row.tsx` (props de
  passagem)
- Modify: `src/components/treino/treino-dia-card.tsx` (passar as duas props
  novas para `SortableTreinoExercicioRow`)

**Interfaces:**
- Consumes: `onPrescricaoChange` (Tarefa 3) e
  `TreinoExercicio.descanso_segundos` (Tarefa 1).
- Produces: `<DescansoChips value={number | null} onChange={(v: number | null) => void} />`.

- [ ] **Step 1: Criar o componente**

`src/components/treino/descanso-chips.tsx`:

```tsx
"use client";

/**
 * Presets em segundos. `null` é o desligado, e é um chip próprio: desligar tem
 * que ser um toque, não "apague o campo".
 *
 * Nunca use 0 para desligado. O atalho ramifica em "tem algum valor" e 0 tem
 * valor: dispararia um timer de zero segundo.
 */
const PRESETS: { valor: number | null; rotulo: string }[] = [
  { valor: null, rotulo: "Nenhum" },
  { valor: 45, rotulo: "45s" },
  { valor: 60, rotulo: "60s" },
  { valor: 90, rotulo: "90s" },
  { valor: 120, rotulo: "2min" },
  { valor: 180, rotulo: "3min" },
];

function rotuloDe(segundos: number) {
  return segundos % 60 === 0 ? `${segundos / 60}min` : `${segundos}s`;
}

interface DescansoChipsProps {
  value: number | null;
  onChange: (value: number | null) => void;
}

export function DescansoChips({ value, onChange }: DescansoChipsProps) {
  // Valor gravado fora dos presets (pelo SQL editor, ou por um preset que mude
  // depois) vira chip ativo extra. Sem isto ele sumiria da tela e a pessoa
  // leria "Nenhum" ativo enquanto o atalho continua tocando o timer.
  const foraDosPresets = value !== null && !PRESETS.some((p) => p.valor === value);
  const opcoes = foraDosPresets ? [...PRESETS, { valor: value, rotulo: rotuloDe(value) }] : PRESETS;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="shrink-0 text-xs text-muted-foreground">Descanso</span>
      {opcoes.map((p) => (
        <button
          key={String(p.valor)}
          type="button"
          onClick={() => onChange(p.valor)}
          aria-pressed={p.valor === value}
          className={`min-h-11 rounded-full px-3.5 text-[13px] font-semibold ${
            p.valor === value ? "bg-accent text-foreground" : "bg-secondary text-muted-foreground"
          }`}
        >
          {p.rotulo}
        </button>
      ))}
    </div>
  );
}
```

As classes são as mesmas dos chips de filtro do histórico
(`src/app/(app)/exercicio/[id]/page.tsx:170`), inclusive o `min-h-11` que é o
alvo de 44px.

- [ ] **Step 2: Acrescentar as props na row**

Em `src/components/treino/treino-exercicio-row.tsx`, na interface
`TreinoExercicioRowProps`, depois de `onRepMaxChange`:

```ts
  /** Descanso entre séries, em segundos. `null` = sem timer no atalho. */
  descansoSegundos: number | null;
  onDescansoChange: (value: number | null) => void;
```

Acrescentar as duas ao destructuring do componente, e importar:

```ts
import { DescansoChips } from "@/components/treino/descanso-chips";
```

- [ ] **Step 3: Renderizar**

No JSX, entre o `div` das reps (o que fecha com
`<span className="shrink-0">reps</span>`) e o `div` do `GrupoMuscularSelect`:

```tsx
      <div className="pl-[26px]">
        <DescansoChips value={descansoSegundos} onChange={onDescansoChange} />
      </div>
```

O `pl-[26px]` é o mesmo recuo das outras linhas da row.

- [ ] **Step 4: Passar pelo sortable**

Em `src/components/treino/sortable-treino-exercicio-row.tsx`, acrescentar à
interface `SortableTreinoExercicioRowProps`, depois de `onRepMaxChange`:

```ts
  descansoSegundos: number | null;
  onDescansoChange: (value: number | null) => void;
```

O componente já espalha `{...rowProps}`, então não há mais nada a mudar nele.

- [ ] **Step 5: Ligar no card**

Em `src/components/treino/treino-dia-card.tsx`, no
`<SortableTreinoExercicioRow>`, depois de `onRepMaxChange`:

```tsx
                    descansoSegundos={te.descanso_segundos}
                    onDescansoChange={(v) => onPrescricaoChange(te.id, { descanso_segundos: v })}
```

- [ ] **Step 6: Confirmar que "Nenhum" grava null, não 0 (Review Focus 1)**

```bash
npm run dev
```

Em Meu Treino, tocar `90s` num exercício, depois tocar `Nenhum`. No SQL editor:

```sql
select id, descanso_segundos from public.treino_exercicios where id = '<te_id>';
```

Esperado: `descanso_segundos` é `NULL`, não `0`. Se vier `0`, o chip está
mandando o número errado e o atalho vai disparar timer de zero segundo.

Conferir também pela API, que é o que o atalho lê:

```bash
curl -s "http://localhost:3000/api/hoje" -H "Authorization: Bearer <TOKEN>"
```

Esperado: `"descanso_segundos": null` naquele item.

- [ ] **Step 7: Confirmar o valor fora dos presets (Review Focus 2)**

No SQL editor, gravar um valor que não é preset:

```sql
update public.treino_exercicios set descanso_segundos = 75 where id = '<te_id>';
```

Recarregar Meu Treino.

Esperado: aparece um chip `75s` ativo, ao lado dos seis. **Não** pode ficar
"Nenhum" ativo — isso faria a pessoa ler "desligado" com o timer ligado.

- [ ] **Step 8: Confirmar o descanso no exercício compartilhado**

Critério de aceite da spec: "mesmo exercício em dois treinos com descansos
diferentes, cada ficha guarda o seu". A Tarefa 3 verificou isso com
`num_series`; aqui verifica-se com a coluna nova, que é a que o atalho lê.

Com um exercício que apareça em dois treinos (a row mostra "compartilhado
com"), pôr `90s` num treino e `2min` no outro. Recarregar.

Esperado: cada ficha mostra o seu chip ativo. Conferir no banco:

```sql
select id, treino_id, descanso_segundos
from public.treino_exercicios
where exercicio_id = '<exercicio_id>';
```

Esperado: duas linhas, `90` e `120`. Se as duas tiverem o mesmo valor, o
`.eq()` da Tarefa 3 está filtrando pela coluna errada.

- [ ] **Step 9: Conferir toque e layout**

Na largura de 430px (DevTools), confirmar que os chips têm 44px de altura,
quebram linha sem cortar, e que o chip ativo se distingue do inativo. Um
exercício com muitas variações não pode empurrar os chips para fora do card.

- [ ] **Step 10: Verificar**

Derrubar o dev server antes do build.

```bash
npm run lint
npx tsc --noEmit
npm run build
```

- [ ] **Step 11: Commit**

```bash
git add src/components/treino/descanso-chips.tsx src/components/treino/treino-exercicio-row.tsx src/components/treino/sortable-treino-exercicio-row.tsx src/components/treino/treino-dia-card.tsx
git commit -m "Adiciona chips de descanso na ficha."
```

---

### Task 5: Documentar o contrato

**Files:**
- Modify: `docs/CEREBRO.md` §7 (bloco "Contrato da API" e o parágrafo
  "Variação do dia (sem reinstalação)")

**Interfaces:**
- Consumes: o payload da Tarefa 2.
- Produces: nada em código.

- [ ] **Step 1: Atualizar o bloco do contrato**

Em `docs/CEREBRO.md` §7, na linha do `GET /api/hoje`, acrescentar a chave ao
fim da lista de campos do exercício:

```
  { ok: true,  treino_nome, exercicios: [{ id, nome, num_series, rep_min, rep_max, ultima_carga, variacao?, descanso_segundos? }] }
```

- [ ] **Step 2: Explicar o campo**

Logo depois do parágrafo "**Variação do dia (sem reinstalação)**":

```
**Descanso por exercício.** `descanso_segundos` é o descanso prescrito naquela
linha da ficha, em segundos, ou `null` se a pessoa não escolheu nenhum. Mora
em `treino_exercicios`, não em `exercicios`: o mesmo movimento pode descansar
90s num treino e 3min em outro. O atalho antigo ignora o campo, como ignora
`variacao`. O atalho novo lê o valor do item escolhido no menu e, **se tem
algum valor**, inicia o timer depois do POST que grava a série.

Nunca troque `null` por `0` para dizer "sem descanso": `0` passa no "tem algum
valor" do Atalhos e dispara um timer de zero segundo.
```

- [ ] **Step 3: Atualizar a data de revisão**

No topo de `docs/CEREBRO.md`, trocar `Última revisão:` para `2026-09-24`.

- [ ] **Step 4: Commit**

```bash
git add docs/CEREBRO.md
git commit -m "Documenta o descanso no contrato do atalho."
```

---

### Task 6: Atalho novo e aviso (fase 2, fora do repositório)

**Não comece esta tarefa sem confirmação explícita.** Ela distribui um link
novo do iCloud e obriga toda a base a reinstalar o atalho e colar o token de
novo. A fase 1 (Tarefas 1 a 5) já está em produção e funcionando sem isto.

**Files:**
- Create: `supabase/migrations/0023_aviso_descanso.sql`
- Fora do repositório: o atalho no app Atalhos, e `NEXT_PUBLIC_SHORTCUT_URL`
  local e na Vercel.

**Interfaces:**
- Consumes: a chave `descanso_segundos` do `GET /api/hoje` (Tarefa 2).
- Produces: nada que o código leia.

- [ ] **Step 1: Juntar as pendências antes de editar**

O pedágio da reinstalação é o mesmo para uma mudança ou dez. Antes de tocar no
atalho, confirmar que esta edição carrega também:

1. O timer (esta spec).
2. A ramificação de erro que o §7 lista como pendente:
   `Obter Valor do Dicionário: error` → `Se tem algum valor` → alerta → parar.
3. Escolher a variação dentro do atalho, que a spec de 2026-08-20 pôs em
   "fora de escopo" **por causa deste mesmo custo**.

Soltar só o timer gasta o pedágio e deixa os outros dois esperando um segundo.

- [ ] **Step 2: Acrescentar as ações do timer**

No editor do Atalhos, **depois** do POST para `/api/registrar` — o descanso
começa quando a série acaba, não quando o menu abre:

```
Obter Valor do Dicionário "descanso_segundos" em [Escolhido] → Descanso
Se [Descanso] tem algum valor
    Iniciar Timer [Descanso] segundos
Fim de Se
```

`[Escolhido]` é o item que o `Escolher da Lista` devolveu, o mesmo dicionário
de onde o atalho já tira o `id` para o POST. Não há requisição nova.

- [ ] **Step 3: Testar no aparelho, os dois caminhos**

Com um exercício de descanso `90` e outro em `Nenhum` no treino de hoje:

- No de 90: registrar a série e confirmar que o timer do relógio inicia em 1:30.
- No sem descanso: registrar a série e confirmar que **nenhum** timer inicia, e
  que nada de errado aparece na tela.

- [ ] **Step 4: Pegar o link só depois da última edição**

Cada salvamento gera link novo, e publicar um link intermediário distribui uma
versão incompleta para sempre (§7). Só copiar o link do iCloud quando os passos
2 e 3 estiverem fechados, e também os itens 2 e 3 do passo 1.

- [ ] **Step 5: Trocar a env nos dois lugares**

`NEXT_PUBLIC_SHORTCUT_URL`, no `.env.local` **e** na Vercel. Depois, deploy.
Sem os dois, os usuários continuam instalando a versão velha.

- [ ] **Step 6: Confirmar que o app entrega o link novo**

Em produção, num iPhone: Dashboard → `ShortcutDialog` → confirmar que o botão
"Instalar atalho" leva ao atalho com timer. Instalar do zero, colar o token na
Import Question, e registrar uma série.

- [ ] **Step 7: Escrever o aviso**

Só agora, com o atalho no ar. `supabase/migrations/0023_aviso_descanso.sql`, no
molde idempotente de `0021`:

```sql
-- Aviso do timer de descanso: presets por exercício na ficha, timer disparado
-- pelo atalho depois de registrar a série.
insert into public.avisos (titulo, corpo)
select
  'Timer de descanso no atalho',
  'Em Meu Treino, cada exercício agora tem um descanso: toque 45s, 60s, 90s, 2min ou 3min. Quem não quiser deixa em Nenhum, e nada muda. No iPhone, reinstale o atalho pelo Dashboard: depois de registrar a série, ele inicia o timer do relógio sozinho, com o tempo daquele exercício. Reinstalar pede o token de novo, uma vez só.'
where not exists (
  select 1 from public.avisos where titulo = 'Timer de descanso no atalho'
);
```

- [ ] **Step 8: Aplicar e verificar**

Rodar a migração no SQL editor. Abrir a caixa de avisos no app e confirmar que
o aviso aparece uma vez. Rodar a migração de novo e confirmar que **não**
duplica.

- [ ] **Step 9: Commit**

```bash
git add supabase/migrations/0023_aviso_descanso.sql
git commit -m "Avisa sobre o timer de descanso."
```
