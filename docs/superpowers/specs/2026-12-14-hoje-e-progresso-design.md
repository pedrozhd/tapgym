# Tela "Hoje" e aba "Progresso"

Data: 2026-12-14. Aprovado em conversa pelo dono a partir do mockup "B. Treino como lista".

## Intenção

Registrar uma série é o caminho mais usado do app e hoje exige trocar de aba: o Dashboard mostra o treino, o Registro grava. A proposta funde os dois numa tela só e tira do caminho os números que não ajudam no meio do treino.

## O que muda

- **Hoje** (`/dashboard`) substitui Dashboard e Registro. Mostra o card do treino do dia com o progresso e, abaixo, os exercícios em lista, cada um com as séries como bolinhas. Um exercício fica aberto por vez, com carga, repetições, qualidade e salvar ali mesmo. Abre por padrão o primeiro incompleto; tocar em outro abre o outro. Ao completar as séries de um exercício, o próximo incompleto abre sozinho.
- **Séries de hoje** do exercício aberto continuam como pílulas tocáveis que abrem a edição (as bolinhas são só indicador, pequenas demais para alvo de toque).
- **Dia de descanso:** mensagem de descanso, o próximo treino da semana e um atalho para Progresso.
- **Progresso** (`/exercicios`) junta maior evolução, volume de séries por grupo e a lista de exercícios com histórico.
- **Navegação:** 3 abas, Hoje, Meu Treino, Progresso.
- **Endereços:** `/dashboard` continua sendo a tela inicial (login, cobrança e middleware apontam para ele). `/registro` redireciona para `/dashboard`.
- O aviso do teste gratuito e o card do atalho continuam no topo de Hoje.

## O que não muda

Meu Treino, detalhe do exercício, folhas, diálogos, API do atalho, acesso e cobrança.

## Decisões de quem implementou

- O cabeçalho de Hoje continua sendo a saudação com avatar e botão do atalho: é onde moram conta e avisos.
- O card "Em foco" com o gráfico pequeno sai: o exercício aberto ocupa esse papel. O gráfico de evolução continua no detalhe do exercício.
- `CargaCard` e `RepsCard` viram blocos compactos lado a lado. Repetições passa a ter menos e mais explícitos, no lugar do card inteiro tocável com um botão dentro de outro (dívida de acessibilidade antiga).
- A aba Hoje mantém a recarga completa ao tocar, como o Dashboard fazia.
