-- =============================================================================
-- N-452 - `drain_default_partitions` executavel por `anon` (funcao operacional)
-- =============================================================================
-- Medido em 2026-12-09 em producao (pmzxbffnbenkmzpnbehb): apos a #477
-- (`20261208233000_grants_anon_fora_das_funcoes.sql`) restaram 43 funcoes de
-- `public` executaveis por `anon`. 42 sao das extensoes `pg_trgm` e
-- `fuzzystrmatch` (owner `supabase_admin`, heranca de `PUBLIC`, intocaveis).
-- A 43a era esta: `public.drain_default_partitions(integer, integer, integer,
-- integer)`, owner `postgres`, com ACL explicita
--
--   {postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}
--
-- A `REVOKE ALL ... FROM PUBLIC, anon, authenticated` das duas migrations que a
-- declaram (`20260726161031_f6cd3ef5...:244` e `20260726161239_27f9cf0b...:200`)
-- nunca teve efeito em producao: o corpo foi substituido pelo painel e, quando o
-- papel `anon` passou a existir no projeto, ele recebeu `EXECUTE` explicito. Em
-- ambiente reconstruido a revogacao funciona; a brecha e so no banco que esta no ar.
--
-- Por que isso importa: e a rotina que drena as particoes `_default` de
-- `plate_detections` e `recognition_logs` (CALL no cron
-- `drain-default-partitions-daily`, 03:07) e adquire trava de transacao
-- compartilhada com `ensure_future_partitions`. Executavel sem login, qualquer um
-- na internet podia disparar a drenagem e, principalmente, tomar a trava e fazer o
-- cron diario falhar em serie.
--
-- Nenhum consumidor legitimo precisa dela: cron roda como owner, e o front nunca
-- a chama (grep de `drain_default_partitions` em `src/` e `supabase/functions/`
-- = 0 ocorrencias).
--
-- Idempotente: `REVOKE` de quem nao tem privilegio e no-op.
--
-- Aplicada em producao? SIM - 2026-12-09, antes dela ser versionada (regra 8:
-- mediu-se depois `anon` de volta a 42 e o cron `drain-default-partitions-daily`
-- com `active = true`).
--
-- ROLLBACK: `GRANT EXECUTE ON PROCEDURE public.drain_default_partitions(integer,
-- integer, integer, integer) TO anon;` -- lint-ignore: R5 reversao ao estado
-- anterior, nao uso novo
-- =============================================================================

BEGIN;

REVOKE ALL ON PROCEDURE public.drain_default_partitions(integer, integer, integer, integer)
  FROM PUBLIC, anon, authenticated;

REVOKE ALL ON PROCEDURE public.drain_default_partitions(integer, integer, integer, integer)
  FROM service_role;

GRANT EXECUTE ON PROCEDURE public.drain_default_partitions(integer, integer, integer, integer)
  TO service_role;

COMMIT;
