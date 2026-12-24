-- Restaura o `x-cron-secret` nas edges protegidas que o cron deixou de autenticar.
--
-- `20261209140000_retencao_video_fila_purga.sql` reescreveu
-- `public.edge_function_cron_extra_headers` com uma lista curta de 4 nomes
-- ('csp-anomaly-notify', 'webhook-events-dispatch', 'push-notify',
-- 'storage-purge') e derrubou, sem intencao, a correcao de
-- `20261205140000_cron_secret_em_todas_as_edges_protegidas.sql`, que entregava
-- o header as edges protegidas por `_shared/cronGuard.ts` e por guarda local
-- (`x-cron-secret` lido direto no index).
--
-- Medido no banco de producao (pmzxbffnbenkmzpnbehb) em 2026-12-10:
--   job 166 csp-anomaly-notify  (na lista curta) -> 200
--   job 164 stream-health-probe (fora da lista)  -> 401 em todos os disparos
--   reproducao: net.http_post com
--     public.edge_function_cron_headers()
--     || public.edge_function_cron_extra_headers('glacier-stuck-monitor')
--   -> 401 {"error":"unauthorized"}
--
-- Jobs mortos por 401 desde 2026-12-09 (todos os disparos): 110
-- maintenance-alerts-dispatch, 111 preview-telemetry-alert, 151
-- connectivity-resolution-alert, 152 cron-watchdog, 153 cron-watchdog-escalate,
-- 159 glacier-stuck-monitor, 160 monitoring-center-dispatch, 163
-- storage-tiering-orchestrator, 164 stream-health-probe, 165
-- vault-coverage-watchdog, 170 watchdog-ack-sla-alert.
--
-- GUARD: a lista abaixo e a fonte unica e tem de acompanhar
-- `grep -rlE "assertCronSecret|x-cron-secret" supabase/functions --include=index.ts`.
-- `scripts/check-cron-secret-parity.mjs` compara as duas pontas e roda no CI.
-- Toda migration que reescrever esta funcao precisa manter a lista completa
-- (foi exatamente uma reescrita parcial que abriu esta regressao).

BEGIN;

CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT case
    -- O orquestrador de tiering recusa a chamada sem `x-orchestrator: 1` e,
    -- desde a guarda, tambem sem o segredo compartilhado.
    when _function = 'storage-tiering-orchestrator' then
      '{"x-orchestrator":"1"}'::jsonb || coalesce(
        (select jsonb_build_object('x-cron-secret', secret)
           from public.internal_cron_secrets where name = 'retention_secret'),
        '{}'::jsonb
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

revoke all on function public.edge_function_cron_extra_headers(text) from PUBLIC, anon, authenticated;

COMMIT;

-- ROLLBACK: restaure o corpo de 20261209140000_retencao_video_fila_purga.sql
-- (lista curta). Nenhum job precisa ser reagendado: os 21 jobs que chamam
-- `edge_function_url` ja passam `edge_function_cron_extra_headers(fn)` e o
-- header e resolvido em tempo de execucao.
