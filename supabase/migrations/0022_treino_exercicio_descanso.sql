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
