-- Desfazer de 20261231230000_relatorio_mensal_do_dia_1.sql
--
-- Tira o relatorio mensal da agenda. Nada de dado some; o diario
-- (`send-report-email-daily`) continua como estava.
--
-- Rode com: psql -v ON_ERROR_STOP=1 --single-transaction

BEGIN;

SELECT cron.unschedule('send-report-email-monthly')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-report-email-monthly');

COMMIT;
