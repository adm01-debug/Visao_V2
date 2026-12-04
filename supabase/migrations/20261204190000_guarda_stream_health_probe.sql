-- Guarda de cron na edge stream-health-probe
--
-- A edge estava com verify_jwt = false e sem guarda interna: um POST da
-- internet sem header nenhum (so a anon key) devolvia 200 e gravava ate 50
-- linhas em stream_health_checks por chamada. Qualquer pessoa podia forcar
-- o probe, poluir a telemetria de saude de stream e consumir saida de rede.
--
-- O cron jobid 113 ("1-59/2 * * * *") e quem deve chamar. Esta migration
-- inclui a edge no helper de headers extras e religa o cron com o header.

BEGIN;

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
      'watchdog-ack-sla-alert',
      'maintenance-alerts-dispatch',
      'stream-health-probe'
    ) THEN coalesce(
      (SELECT jsonb_build_object('x-cron-secret', secret)
         FROM public.internal_cron_secrets WHERE name = 'retention_secret'),
      '{}'::jsonb
    )
    ELSE '{}'::jsonb
  END;
$fn$;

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
       AND command LIKE '%stream-health-probe%'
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
    PERFORM cron.alter_job(job_id => r.jobid, command => novo_command);
    RAISE NOTICE 'cron % religado com x-cron-secret', r.jobid;
  END LOOP;
END $$;

COMMIT;

-- ROLLBACK:
-- BEGIN;
-- CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
-- RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO 'public'
-- AS $fn$
--   SELECT CASE
--     WHEN _function = 'storage-tiering-orchestrator' THEN '{"x-orchestrator":"1"}'::jsonb
--     WHEN _function IN ('csp-anomaly-notify','glacier-stuck-monitor','monitoring-center-dispatch',
--                        'preview-telemetry-alert','vault-coverage-watchdog','watchdog-ack-sla-alert',
--                        'maintenance-alerts-dispatch')
--       THEN coalesce((SELECT jsonb_build_object('x-cron-secret', secret)
--                        FROM public.internal_cron_secrets WHERE name = 'retention_secret'), '{}'::jsonb)
--     ELSE '{}'::jsonb
--   END;
-- $fn$;
-- COMMIT;
