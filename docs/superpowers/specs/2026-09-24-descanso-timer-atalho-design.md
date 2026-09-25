# Timer de descanso (ficha + atalho) — Design

Data: 2026-09-24
Status: aprovado, não implementado

## Objetivo

O descanso entre séries é prescrição, como número de séries e faixa de reps,
e hoje mora só na cabeça de quem treina. A pessoa passa a definir o descanso
por exercício na ficha; o atalho do iPhone, ao terminar de registrar a série,
inicia o timer do relógio com esse valor, sem abrir o app.

Tudo é opcional: exercício sem descanso definido não dispara timer nenhum.

## Fora de escopo

- **Timer dentro do app web.** A aba não fica aberta entre séries e o iOS não
  garante contagem em background. O timer é o do relógio do iPhone, disparado
  pelo atalho. Um timer na tela seria uma segunda implementação, pior, do que
  o atalho já faz bem.
- **Descanso por variação.** A variação é rótulo de implemento; o descanso é
  da prescrição do exercício naquele treino.
- **Descanso diferente na última série.** Exigiria o atalho saber em que série
  está, que ele não sabe.
- **Ajustar o descanso pelo Registro**, no meio do treino. A ficha é o lugar
  da prescrição.
- **Descanso no PDF de Meu Treino.** Barato de acrescentar depois; não na v1.
- **Interruptor geral de timer na conta.** Ver decisão 2.

## Decisões

1. **A coluna mora em `treino_exercicios`, não em `exercicios`.** É prescrição,
   e prescrição já mora lá (`num_series`, `rep_min`, `rep_max`). Consequência
   desejada: o mesmo exercício compartilhado entre dois treinos pode descansar
   90s no dia de hipertrofia e 3min no dia pesado. Em `exercicios` seria um
   valor só para os dois.
2. **`null` é o desligado, e não existe interruptor geral.** Um toggle na conta
   somado a valores por exercício cria precedência ("desligado no geral mas
   preenchido no exercício"), que é bug esperando acontecer. Com `null` o
   estado é um só, e fica visível no mesmo lugar onde se configura.
3. **Sem default no banco.** As linhas que já existem nascem `null`. Nenhum
   usuário ganha timer que não pediu, que é o que "opcional" quer dizer.
4. **Campo aditivo no payload, como o `variacao`.** O atalho instalado não lê
   `descanso_segundos` e ignora. A API e a UI podem ir a produção antes do
   atalho novo, sem quebrar ninguém e sem pedir reinstalação.
5. **O atalho novo é pedágio pago uma vez.** Ver "Atalho".
6. **Presets, não campo numérico.** Ver "UI".

## Dados

Migração `0022_treino_exercicio_descanso.sql`:

```sql
alter table public.treino_exercicios
  add column if not exists descanso_segundos integer
    check (descanso_segundos is null or descanso_segundos between 10 and 600);
```

- Nullable e sem default (decisão 3).
- `between 10 and 600`: abaixo de 10s não é descanso, acima de 10min é outro
  esporte. O check aceita qualquer valor na faixa, não só os presets: a UI
  oferece seis, o banco não precisa saber disso.
- Sem policy nova. A coluna entra numa tabela que já tem RLS por dono do
  treino, e as policies existentes cobrem `select` e `update`.

## API

`GET /api/hoje`, uma chave a mais em cada item de `exercicios`:

    descanso_segundos: te.descanso_segundos,

Contrato passa a ser:

    { id, nome, num_series, rep_min, rep_max, ultima_carga, variacao?, descanso_segundos? }

`null` quando não configurado. `POST /api/registrar` não muda: o descanso não
é gravado na série, é prescrição lida na hora.

Documentar em `docs/CEREBRO.md` §7, junto do `variacao`.

## UI (Meu Treino)

Chips de preset na row do exercício, abaixo da linha de séries e reps:

    Descanso  ( Nenhum ) (45s) (60s) (●90s) (2min) (3min)

- Valores gravados, em segundos: `null`, `45`, `60`, `90`, `120`, `180`. Os
  rótulos `2min` e `3min` são de tela; a coluna guarda segundos, como o nome
  dela diz.
- **`Nenhum` é um chip, não um campo vazio.** Desligar tem que ser um toque,
  não "apague o que está escrito". É a decisão 2 aparecendo na tela.
- Alvo de toque 44px, dark-only, mesma linguagem dos chips de filtro do
  histórico do exercício.
- Valor fora dos presets (vindo do banco) renderiza como chip ativo extra, em
  vez de sumir da tela.

`TreinoExercicioRow` ganha `descansoSegundos: number | null` e
`onDescansoChange`.

**Trocar a assinatura posicional.** Hoje `treino-dia-card` chama:

    onSeriesConfigChange(te.id, v, te.rep_min, te.rep_max)

Com descanso viram cinco posicionais, os quatro últimos números
intercambiáveis: trocar dois de lugar compila, passa no lint e grava o valor
errado. Vira patch:

    onPrescricaoChange(te.id, { descanso_segundos: v })

Não é refactor oportunista: é a linha que esta feature edita.

## Atalho

Ações novas, **depois** do POST que registra a série: o descanso começa quando
a série acaba, não quando o menu abre.

    Obter Valor do Dicionário "descanso_segundos" em [Escolhido] → Descanso
    Se [Descanso] tem algum valor
        Iniciar Timer [Descanso] segundos

`[Escolhido]` é o item que a pessoa selecionou no menu, o mesmo dicionário de
onde o atalho já tira o `id` para o POST. Não há requisição extra.

`Se tem algum valor` é a mesma condição que o atalho já usa no campo `error`
(§7): booleano de JSON vira 1/0 no Atalhos e a comparação é instável entre
versões do iOS.

**Custo, e por que ele se paga uma vez.** Editar o atalho gera link novo do
iCloud, e o antigo serve a versão velha para sempre. Então: pegar o link
depois da última edição, trocar `NEXT_PUBLIC_SHORTCUT_URL` local **e** na
Vercel, e fazer deploy. Toda a base precisa reinstalar e colar o token de novo
para ganhar o timer.

Como o pedágio é o mesmo para uma mudança ou dez, o atalho novo deve sair
carregando também o que o §7 lista como pendente, terminar a ramificação de
erro (`error` → alerta → parar), e o que foi adiado justamente por causa
desse custo: escolher a variação dentro do atalho, "fora de escopo" da spec de
2026-08-20. Soltar o timer sozinho gasta o pedágio e deixa os outros dois
esperando um segundo.

## Aviso

Migração `0023_aviso_descanso.sql`, insert idempotente por título, no mesmo
molde de `0017` / `0019` / `0021`.

**Vai junto com o atalho, não com a API.** Um aviso que anuncia timer antes de
existir atalho que o dispare manda a base inteira reinstalar à toa.

## Fases

1. **Migração + API + UI.** Vai a produção sozinha, sem tocar no atalho. Quem
   configurar um descanso não vê efeito ainda, e nada quebra.
2. **Atalho novo** (timer + ramificação de erro + variação no menu), link novo,
   env trocada nos dois lugares, deploy, e então o aviso.

A fase 1 não depende da 2 e não a bloqueia.

## Critérios de aceite

- Exercício sem descanso: `/api/hoje` devolve `descanso_segundos: null` e o
  atalho não inicia timer.
- Exercício com 90s: o payload traz `90` naquele item, e só naquele.
- Mesmo exercício em dois treinos com descansos diferentes: cada ficha guarda
  o seu.
- Atalho antigo, sem as ações novas, continua registrando série normalmente
  contra a API nova.
- `npm run lint`, `npx tsc --noEmit` e `npm run build` passam.
- Migração aplicada antes do deploy (§14).

## Não fazer

- Default no banco, ou preencher descanso em exercício que já existe.
- Gravar o descanso na série. É prescrição, não fato do treino.
- Sinalizar "sem descanso" com `0` em vez de `null`. `0` é um valor: passa no
  `tem algum valor` do Atalhos e dispara um timer de zero segundo.
- Renomear `descanso_segundos` depois que o atalho novo estiver distribuído.

---

## Revisão de 2026-09-25: chips viraram select

A decisão 6 (presets em chips) e a seção "UI (Meu Treino)" acima descrevem o
que foi implementado e **já não é o que está no código**. O corpo fica como
estava, porque spec datado é registro do que se decidiu na época.

O que mudou, e por quê:

- **Seis chips de 44px enrolavam em duas linhas** e viravam o elemento mais
  chamativo da row, maior que o nome do exercício. Custavam ~90px num card que
  já empilhava cinco blocos sem hierarquia.
- **O estado ativo mal se via.** `--accent` e `--secondary` são os dois
  `#16181c` no tema dark, então chip selecionado e não selecionado têm o mesmo
  fundo: a única diferença era a cor do texto. As classes vieram dos chips de
  filtro do histórico, onde o defeito existe igual mas pesa menos, porque lá
  são dois ou três chips, não seis.
- **Virou `DescansoSelect`**, no padrão do `GrupoMuscularSelect`: `<select>`
  nativo invisível sobre um badge de 28px, alvo de toque de 44px por
  `-inset-y-2`. No iPhone abre o picker nativo do iOS. O valor passa a estar
  escrito no badge, então não depende de um contraste de fundo que não existe.
- **Passou a renderizar só no iOS.** O timer é disparado pelo atalho, que é
  exclusivo do iPhone; fora dele o controle gravava no banco sem nunca fazer
  nada acontecer. Consequência aceita: quem tem iPhone mas monta a ficha no
  desktop ajusta o descanso pelo próprio iPhone. O valor é da conta, não do
  aparelho.

O resto da spec (dados, API, contrato do atalho, fases, o `null` que nunca
pode virar `0`) continua valendo sem mudança.
