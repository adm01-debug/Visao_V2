-- N-056 — relatorio diario por e-mail (template `tmpl_report_v1`).
--
-- Por que existe: o `docs/INTEGRATIONS.md` previa o template de relatorio, mas
-- nenhum envio existia — a situacao do sistema so era visivel no painel. Esta
-- migration agenda o disparo diario da edge `send-report-email`.
--
-- Regras respeitadas:
-- - nenhum segredo no texto do comando: a URL sai de `edge_function_url()` e os
--   headers de `edge_function_cron_headers()`/`edge_function_cron_extra_headers()`
--   (mesmo padrao dos outros 14 jobs);
-- - `x-cron-secret` vem de `internal_cron_secrets.retention_secret`; sem ele a
--   edge responde 401 (comportamento visivel em `net._http_response`);
-- - idempotente: `cron.unschedule` antes do `cron.schedule`.
--
-- A edge precisa dos segredos `RESEND_API_KEY` e `REPORT_EMAIL_TO` (ou
-- `MAINTENANCE_ALERT_EMAIL`) no projeto; sem eles ela responde 503 explicando o
-- que falta, e o job continua agendado.

BEGIN;

SELECT cron.unschedule('send-report-email-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-report-email-daily');

SELECT cron.schedule(
  'send-report-email-daily',
  '0 11 * * *',
  $$SELECT net.http_post(
      url := public.edge_function_url('send-report-email'),
      headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('send-report-email'),
      body := '{"window_hours": 24}'::jsonb,
      timeout_milliseconds := 30000
    )$$
);

COMMIT;

-- ROLLBACK:
-- SELECT cron.unschedule('send-report-email-daily');
-- (a edge `send-report-email` pode ficar deployada: sem o job ninguem a chama)
