-- Liga de ponta a ponta a guarda x-cron-secret das edges disparadas por cron.
--
-- Contexto: glacier-stuck-monitor, monitoring-center-dispatch,
-- preview-telemetry-alert, vault-coverage-watchdog e watchdog-ack-sla-alert
-- ficam com verify_jwt=false (necessario para o pg_cron) e passaram a exigir o
-- header x-cron-secret quando RETENTION_SECRET existir. Sem esta migration o
-- header nunca era enviado e os crons quebrariam ao configurar o secret.
--
-- O valor do secret nasce aqui, aleatorio, e vive apenas em
-- public.internal_cron_secrets (RLS fechada). Nunca vai para o repositorio.

BEGIN;

-- 1) Secret compartilhado, gerado no proprio banco.
INSERT INTO public.internal_cron_secrets (name, secret)
SELECT 'retention_secret', encode(gen_random_bytes(32), 'hex')
WHERE NOT EXISTS (
  SELECT 1 FROM public.internal_cron_secrets WHERE name = 'retention_secret'
);

-- 2) A funcao de headers extras passa a devolver x-cron-secret para as edges
--    protegidas (antes so csp-anomaly-notify e storage-tiering-orchestrator).
CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT CASE
    WHEN _function = 'storage-tiering-orchestrator' THEN '{"x-orchestrator":"1"}'::jsonb
    WHEN _function IN (
      'csp-anomaly-notify',
      'glacier-stuck-monitor',
      'monitoring-center-dispatch',
      'preview-telemetry-alert',
      'vault-coverage-watchdog',
      'watchdog-ack-sla-alert'
    ) THEN coalesce(
      (SELECT jsonb_build_object('x-cron-secret', secret)
         FROM public.internal_cron_secrets WHERE name = 'retention_secret'),
      '{}'::jsonb
    )
    ELSE '{}'::jsonb
  END;
$fn$;

-- 3) Cada cron das edges protegidas passa a enviar os headers extras.
--    Recriado com 5 campos de schedule (6 campos fica mudo neste banco).
DO $$
DECLARE
  r RECORD;
  novo_command text;
  fn_name text;
BEGIN
  FOR r IN
    SELECT jobid, command
      FROM cron.job
     WHERE command LIKE '%edge_function_cron_headers()%'
       AND command NOT LIKE '%edge_function_cron_extra_headers%'
       AND command ~ '(glacier-stuck-monitor|monitoring-center-dispatch|preview-telemetry-alert|vault-coverage-watchdog|watchdog-ack-sla-alert|csp-anomaly-notify)'
  LOOP
    fn_name := substring(r.command from 'edge_function_url\(\s*''([a-z0-9-]+)''');
    IF fn_name IS NULL THEN
      CONTINUE;
    END IF;
    novo_command := replace(
      r.command,
      'public.edge_function_cron_headers()',
      'public.edge_function_cron_headers() || public.edge_function_cron_extra_headers(' ||
        quote_literal(fn_name) || ')'
    );
    -- cron.job nao aceita UPDATE direto para o role da aplicacao; alter_job e o caminho oficial.
    PERFORM cron.alter_job(job_id => r.jobid, command => novo_command);
  END LOOP;
END
$$;

COMMIT;

-- ROLLBACK:
-- BEGIN;
-- DO $$ DECLARE r RECORD; BEGIN
--   FOR r IN SELECT jobid, command FROM cron.job
--            WHERE command LIKE '%edge_function_cron_extra_headers%'
--   LOOP PERFORM cron.alter_job(job_id => r.jobid,
--     command => regexp_replace(r.command, ' \|\| public\.edge_function_cron_extra_headers\([^)]*\)', '')); END LOOP;
-- END $$;
-- CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
-- RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO 'public' AS $$
--   SELECT CASE WHEN _function = 'storage-tiering-orchestrator' THEN '{"x-orchestrator":"1"}'::jsonb
--     WHEN _function = 'csp-anomaly-notify' THEN coalesce((select jsonb_build_object('x-cron-secret', secret) from public.internal_cron_secrets where name = 'retention_secret'), '{}'::jsonb)
--     ELSE '{}'::jsonb END $$;
-- DELETE FROM public.internal_cron_secrets WHERE name = 'retention_secret';
-- COMMIT;
