BEGIN;

-- 20261203210000_espalha_crons_startup_timeout
-- ARQUIVO DE REGISTRO (E104 / PR #926, trazido em #961). Nao altera o banco.
--
-- Esta versao JA CONSTA em producao em supabase_migrations.schema_migrations:
--   version 20261203210000 | name espalha_crons_startup_timeout
-- O arquivo nao existia na main: o repositorio nao descrevia o que o banco tem.
--
-- O corpo original NAO e reaplicado de proposito. Ele alterava cron.job por
-- jobid 31..119, e esses ids nao correspondem mais aos jobs citados no proprio
-- arquivo (o jobid de camera-schedules-tick em producao nao e 31). Reaplicar
-- como estava mexeria na cadencia do cron errado. O espalhamento por minuto foi
-- superado por 20261211100000 (restaura a cadencia de minuto) e 20261212233000
-- (consolida o tique do minuto em tique-crons-um-minuto).
--
-- ROLLBACK: nada a reverter. Este arquivo nao executa DDL nem DML; apenas emite
-- um aviso. O registro em schema_migrations permanece como ja estava em producao.

DO $neutralizado$
BEGIN
  RAISE NOTICE '20261203210000_espalha_crons_startup_timeout: arquivo de registro, sem efeito no banco. Superada por 20261211100000 e 20261212233000.';
END
$neutralizado$;

COMMIT;
