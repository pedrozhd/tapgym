-- Aviso da otimização da busca do treino pelo atalho (GET /api/hoje): as
-- leituras do banco passaram a rodar juntas em vez de em fila.
--
-- Sem link, igual à 0019 e diferente da 0023: a mudança é toda no servidor,
-- e atalho já instalado ganha a melhora sem reinstalar. O texto diz isso
-- explicitamente, porque os avisos anteriores sobre o atalho pediam para
-- baixar uma versão nova e quem lê este espera o mesmo.
--
-- "deve abrir mais rápido", não um número: o ganho não foi medido com conta
-- real, e depende da rede de quem usa.
--
-- `where not exists`: se a 0024 retentar depois de um insert que deu certo,
-- não duplica o mesmo comunicado.
insert into public.avisos (titulo, corpo)
select
  'Atalho mais rápido',
  'Otimizamos a busca do treino pelo atalho do iPhone. O servidor passou a responder em menos etapas, então a lista de exercícios deve abrir mais rápido depois que você toca no atalho. Você não precisa reinstalar nem mudar nada: a melhora já vale para o atalho que está no seu iPhone. O registro pelo app continua igual.'
where not exists (
  select 1 from public.avisos where titulo = 'Atalho mais rápido'
);
