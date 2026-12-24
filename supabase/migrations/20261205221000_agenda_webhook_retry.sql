-- N-187: drenagem da fila de retry de webhook a cada minuto.
--
-- A edge `webhook-retry` processa ate 20 linhas vencidas por execucao. Com 1
-- minuto de cadencia, uma entrega com espera de 1m sai no minuto seguinte e a
-- de 1h sai dentro da hora, como docs/WEBHOOKS.md:81-96 descreve.
--
-- ROLLBACK:
--   DO $$ BEGIN
--     IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'webhook-retry-tick') THEN
--       PERFORM cron.unschedule('webhook-retry-tick');
--     END IF;
--   END $$;

BEGIN;

DO $jobs$
DECLARE
  v_cmd text;
BEGIN
  v_cmd := $cmd$
    SELECT net.http_post(
      url := public.edge_function_url('webhook-retry'),
      headers := public.edge_function_cron_headers()
        || public.cron_internal_secret('webhook_retry'),
      body := '{}'::jsonb,
      timeout_milliseconds := 55000
    );
  $cmd$;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'webhook-retry-tick') THEN
    PERFORM cron.alter_job(
      (SELECT jobid FROM cron.job WHERE jobname = 'webhook-retry-tick'),
      schedule => '* * * * *',
      command => v_cmd
    );
  ELSE
    PERFORM cron.schedule('webhook-retry-tick', '* * * * *', v_cmd);
  END IF;
  RAISE NOTICE 'job webhook-retry-tick agendado';
END
$jobs$;

COMMIT;
