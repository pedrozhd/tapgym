-- Aviso do redesign de dezembro/2026: linguagem preto e branco e a
-- reorganização das telas (Hoje, Meu Treino, Progresso).
--
-- Sem link: é mudança de app, nada a instalar. O texto diz onde foi parar o
-- que mudou de lugar (Registro virou parte de Hoje, o histórico foi para
-- Progresso), porque quem já usava vai procurar as abas antigas, e um aviso
-- que só fala de "visual novo" não responde "cadê o Registro".
--
-- `where not exists`: se a 0025 retentar depois de um insert que deu certo,
-- não duplica o mesmo comunicado.
insert into public.avisos (titulo, corpo)
select
  'Novo visual e telas reorganizadas',
  'O TapGym está de cara nova: preto e branco, mais limpo e com cantos mais arredondados. As telas também mudaram de lugar. Dashboard e Registro viraram uma tela só, Hoje: o treino do dia aparece em lista e você registra a série ali mesmo, tocando no exercício. Em Meu Treino, a semana fica no topo, você toca no dia para ver o treino dele, e tocar num exercício abre a edição. A aba Progresso reúne sua frequência das últimas 12 semanas, os recordes de carga mais recentes, as séries por grupamento na semana e o histórico de cada exercício. Seus treinos e todo o seu histórico continuam os mesmos, e o atalho do iPhone funciona como antes.'
where not exists (
  select 1 from public.avisos where titulo = 'Novo visual e telas reorganizadas'
);
