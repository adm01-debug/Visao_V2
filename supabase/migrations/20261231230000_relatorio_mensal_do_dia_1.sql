-- E484 (parte 1) — relatorio mensal do sistema no dia 1.
--
-- Por que existe: so o relatorio diario das ultimas 24h estava agendado
-- (`send-report-email-daily`). O mes nunca era relatado — quem le os numeros do
-- sistema recebia 30 e-mails de um dia e nenhum do mes.
--
-- Reaproveita a edge `send-report-email` (template `tmpl_report_v1`) com a
-- janela do mes de calendario anterior: no dia 1, `date_trunc('day', now()) - 1 dia`
-- e o ultimo dia do mes que acabou (28, 29, 30 ou 31). Multiplicado por 24 da
-- as horas da janela, entao fevereiro manda 672h e marco manda 744h.
--
-- Segue o padrao dos outros jobs: URL de `edge_function_url()` e headers de
-- `edge_function_cron_headers()`/`edge_function_cron_extra_headers()`, sem
-- segredo escrito no texto do comando. Idempotente (`cron.unschedule` antes).
--
-- Roda a 01:10 UTC do dia 1: depois da virada em qualquer fuso do Brasil.
-- BEGIN/COMMIT: falha no meio nao deixa metade agendada.
-- ROLLBACK: supabase/rollbacks/20261231230000_relatorio_mensal_do_dia_1.sql:
--
--   BEGIN;
--   SELECT cron.unschedule('send-report-email-monthly');
--   COMMIT;
--
-- Rodar com `psql -v ON_ERROR_STOP=1 --single-transaction`.
--
-- O corpo do net.http_post usa a mesma expressao da janela de proposito: o
-- e-mail do mes tem de dizer "ultimos 31 dias" e nao "ultimas 744 horas".
--
-- A liberacao e do dono (cron em producao). O desfazer fica em
-- `supabase/rollbacks/` com o mesmo numero desta migration.

BEGIN;

SELECT cron.unschedule('send-report-email-monthly')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-report-email-monthly');

SELECT cron.schedule(
  'send-report-email-monthly',
  '10 1 1 * *',
  $job$SELECT net.http_post(
      url := public.edge_function_url('send-report-email'),
      headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers('send-report-email'),
      body := jsonb_build_object(
        'window_hours',
        extract(day FROM (date_trunc('day', now()) - interval '1 day'))::int * 24
      ),
      timeout_milliseconds := 30000
    )$job$
);

COMMIT;
