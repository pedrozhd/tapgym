-- Aviso do timer de descanso: o badge Descanso na linha do exercício (Meu
-- Treino) e o timer disparado pelo atalho depois que a série é registrada.
--
-- Leva link, igual à 0017 e diferente da 0019: o timer só existe no atalho, e
-- atalho instalado não se atualiza sozinho. Sem o botão, o aviso anuncia uma
-- função que ninguém consegue ligar.
--
-- `link_somente_ios = true` esconde o botão fora do iOS, mas não esconde o
-- texto, então o corpo diz explicitamente que a opção é do iPhone: o controle
-- não renderiza no Android (ver DescansoSelect), e prometer o timer a quem não
-- pode tê-lo é o oposto do que a landing faz ao dizer "Atalho no iPhone"
-- (docs/CEREBRO.md §1).
--
-- A última frase é sobre a lista de variações, que saiu da row e virou folha
-- no mesmo release: quem já usava vai reparar que ela sumiu, e um aviso que
-- não explica isso gera dúvida de bug.
--
-- `where not exists`: se a 0023 retentar depois de um insert que deu certo,
-- não duplica o mesmo comunicado.
insert into public.avisos (titulo, corpo, link_label, link_url, link_somente_ios)
select
  'Timer de descanso no atalho',
  'No iPhone, cada exercício da sua ficha passa a ter um tempo de descanso. Em Meu Treino, toque no badge Descanso da linha do exercício e escolha 45s, 60s, 90s, 2min ou 3min; quem não quiser deixa em Nenhum e nada muda. Depois que você registra a série, o atalho inicia o timer do relógio sozinho, com o tempo daquele exercício. Para isso, baixe a versão nova do atalho pelo botão abaixo e cole o token quando ele perguntar. No Android essa opção não aparece, porque o timer depende do atalho e o app Atalhos só existe no iPhone. Na mesma tela, as variações do exercício saíram da lista e agora abrem num painel pelo badge Variação, com renomear, apagar e criar no mesmo lugar.',
  'Baixar atalho atualizado',
  'https://www.icloud.com/shortcuts/396f0ecc360e42e891dacd6150d3caa2',
  true
where not exists (
  select 1 from public.avisos where titulo = 'Timer de descanso no atalho'
);
