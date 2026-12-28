-- =============================================================================
-- x-cron-secret: cobre as duas edges de cron que ficaram fora da lista
-- =============================================================================
-- Causa raiz: `assertCronSecret` (_shared/cronGuard.ts) passou a exigir o header
-- em 16 edges. A migration 20261211120000 entregou o segredo a 16 nomes, mas
-- `camera-health-monitor` (*/3 * * * *) e `rtsp-revalidate-scheduler`
-- (* * * * *, job 112) nunca entraram na lista - e tambem nunca ganharam a
-- guarda no codigo. Resultado: as duas rodam com `verify_jwt = false` sem
-- nenhuma checagem propria, entao qualquer cliente na internet pode aciona-las.
--
-- As duas mudancas vao JUNTAS de proposito. Aplicar so a guarda no codigo, sem
-- esta migration, faz as duas responderem 401 em todo disparo do pg_cron -
-- exatamente a regressao de 2026-12-10 (job 164 `stream-health-probe` em 401)
-- que a 20261211120000 existe para corrigir e que
-- `npm run check:cron-secret-parity` vigia.
--
-- ROLLBACK: reaplicar o CREATE OR REPLACE de `edge_function_cron_extra_headers`
-- que esta no CORPO de 20261211120000_crons_entregam_segredo_a_todas_as_edges.sql.
-- Nao usar o texto do cabecalho daquele arquivo: e uma versao mais antiga e
-- tiraria o segredo de outras edges. Nao usar DROP: perderia as permissoes.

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
      'camera-health-monitor',
      'connectivity-resolution-alert',
      'cron-watchdog',
      'cron-watchdog-escalate',
      'csp-anomaly-notify',
      'glacier-stuck-monitor',
      'maintenance-alerts-dispatch',
      'monitoring-center-dispatch',
      'preview-telemetry-alert',
      'push-notify',
      'rtsp-revalidate-scheduler',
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

COMMENT ON FUNCTION public.edge_function_cron_extra_headers(text) IS
  'Headers extras entregues aos jobs de pg_cron por edge. Edges que leem x-cron-secret precisam estar listadas aqui, senao respondem 401. Gate: npm run check:cron-secret-parity.';

COMMIT;