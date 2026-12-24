-- Entrega do segredo de cron a TODAS as edge functions que o exigem.
--
-- Causa raiz: `assertCronSecret` (supabase/functions/_shared/cronGuard.ts) passou
-- a exigir o header `x-cron-secret` em 17 edge functions, mas o helper
-- `public.edge_function_cron_extra_headers` so montava esse header para 4 delas.
-- As outras 13 recebiam apenas a chave publica do projeto e respondiam 401:
--   * stream-health-probe (30 chamadas/h) - nenhum stream era sondado
--   * maintenance-alerts-dispatch (1/h)   - nenhum alerta de manutencao despachado
--   * monitoring-center-dispatch, cron-watchdog, cron-watchdog-escalate,
--     connectivity-resolution-alert, glacier-stuck-monitor,
--     preview-telemetry-alert, vault-coverage-watchdog, watchdog-ack-sla-alert,
--     storage-tiering-orchestrator, send-report-email, webhook-retry
-- Medido em producao: ~50 respostas 401/hora e `maintenance_alert_dispatches`
-- vazia, com alertas criticos sem despacho ha centenas de horas.
--
-- A lista abaixo e a uniao das funcoes que leem `x-cron-secret` no codigo.
-- `storage-tiering-orchestrator` continua precisando de `x-orchestrator: 1`
-- alem do segredo.
--
-- ROLLBACK:
--   BEGIN;
--   CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
--   RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public'
--   AS $function$
--     SELECT case
--       when _function = 'storage-tiering-orchestrator' then '{"x-orchestrator":"1"}'::jsonb
--       when _function in ('csp-anomaly-notify', 'webhook-events-dispatch', 'push-notify', 'storage-purge') then coalesce(
--         (select jsonb_build_object('x-cron-secret', secret)
--            from public.internal_cron_secrets where name = 'retention_secret'),
--         '{}'::jsonb
--       )
--       else '{}'::jsonb
--     end
--   $function$;
--   COMMIT;

BEGIN;

CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT case
    when _function = 'storage-tiering-orchestrator' then coalesce(
      (select jsonb_build_object('x-orchestrator', '1', 'x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{"x-orchestrator":"1"}'::jsonb
    )
    when _function in (
      'connectivity-resolution-alert',
      'cron-watchdog',
      'cron-watchdog-escalate',
      'csp-anomaly-notify',
      'glacier-stuck-monitor',
      'maintenance-alerts-dispatch',
      'monitoring-center-dispatch',
      'preview-telemetry-alert',
      'push-notify',
      'send-report-email',
      'storage-purge',
      'stream-health-probe',
      'vault-coverage-watchdog',
      'watchdog-ack-sla-alert',
      'webhook-events-dispatch',
      'webhook-retry'
    ) then coalesce(
      (select jsonb_build_object('x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{}'::jsonb
    )
    else '{}'::jsonb
  end
$function$;

-- Prova: nenhuma funcao que exige o segredo pode ficar sem ele.
DO $prova$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT f FROM unnest(ARRAY[
      'connectivity-resolution-alert','cron-watchdog','cron-watchdog-escalate',
      'csp-anomaly-notify','glacier-stuck-monitor','maintenance-alerts-dispatch',
      'monitoring-center-dispatch','preview-telemetry-alert','push-notify',
      'send-report-email','storage-purge','stream-health-probe',
      'vault-coverage-watchdog','watchdog-ack-sla-alert',
      'webhook-events-dispatch','webhook-retry','storage-tiering-orchestrator'
    ]) AS t(f)
  LOOP
    IF coalesce(public.edge_function_cron_extra_headers(r.f) ->> 'x-cron-secret', '') = '' THEN
      RAISE EXCEPTION 'funcao % ficaria sem x-cron-secret', r.f;
    END IF;
  END LOOP;
END
$prova$;

COMMIT;
