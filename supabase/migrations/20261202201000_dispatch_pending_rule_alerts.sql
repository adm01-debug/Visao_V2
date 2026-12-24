-- Liga o motor de regras: alerta novo passa a ser avaliado contra as regras.
--
-- Estado medido em producao (pmzxbffnbenkmzpnbehb, 2026-12-02):
--   select count(*) from rules where is_active;   -- 8, todas de ti@promobrindes.com.br
--   select count(*) from rule_executions;         -- 0
-- O dono configurou 8 regras com acoes alert, notify, record e lockdown, e
-- nenhuma executou uma vez. A causa nao e a edge: process-automation-rules
-- esta implantada e ACTIVE. E que nada nunca a chamou. O unico chamador no
-- repo e replay-rule-execution, que serve para reexecutar a mao.
--
-- Esta migration cria o gatilho que faltava, no mesmo padrao dos outros 20
-- crons do banco (net.http_post + public.edge_function_url +
-- public.edge_function_cron_headers).
--
-- Desenho:
--   - alerts.rules_processed_at marca o que ja foi despachado. E a unica
--     forma honesta de saber: rule_executions so recebe linha quando alguma
--     regra CASA, logo nao serve de controle (alerta sem regra casada
--     voltaria para a fila para sempre).
--   - Uma marca d'agua fixa na consulta limita a fila ao que nasceu depois de
--     o motor ser ligado. Sem isso o primeiro tique despacharia os 53 mil
--     alertas historicos, e a maioria e lixo do seed de mock que a #268
--     cortou. O backfill por UPDATE foi tentado e descartado: reescrever 53
--     mil linhas estourou o statement_timeout no ensaio contra producao.
--   - FOR UPDATE SKIP LOCKED + claim antes do post: no maximo uma vez por
--     alerta. Se a edge falhar, o alerta nao volta para a fila; e o mesmo
--     compromisso dos outros crons deste banco, e evita tempestade de
--     repeticao. A falha fica visivel em net._http_response.
--   - is_test = false: alerta de teste nao gasta invocacao de edge.
--
-- ROLLBACK:
--   BEGIN;
--   SELECT cron.unschedule('dispatch-pending-rule-alerts');
--   DROP FUNCTION IF EXISTS public.dispatch_pending_rule_alerts(integer);
--   DROP INDEX IF EXISTS public.alerts_pendentes_de_regra_idx;
--   ALTER TABLE public.alerts DROP COLUMN IF EXISTS rules_processed_at;
--   COMMIT;
--   Reverter devolve o motor de regras ao estado de nunca executar. A coluna
--   e o indice sao aditivos e nao atrapalham nada se ficarem.

BEGIN;

ALTER TABLE public.alerts
  ADD COLUMN IF NOT EXISTS rules_processed_at timestamptz;

COMMENT ON COLUMN public.alerts.rules_processed_at IS
  'Quando o alerta foi despachado para process-automation-rules. NULL = na fila.';

-- Indice parcial: so as linhas da fila, nao os 50 mil alertas historicos.
CREATE INDEX IF NOT EXISTS alerts_pendentes_de_regra_idx
  ON public.alerts (created_at)
  WHERE rules_processed_at IS NULL;

CREATE OR REPLACE FUNCTION public.dispatch_pending_rule_alerts(p_limit integer DEFAULT 25)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  _despachados integer := 0;
  _a           record;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 200 THEN
    RAISE EXCEPTION 'p_limit fora de 1..200: %', p_limit;
  END IF;

  FOR _a IN
    UPDATE public.alerts a
       SET rules_processed_at = now()
     WHERE a.id IN (
             SELECT id
               FROM public.alerts
              WHERE rules_processed_at IS NULL
                AND is_test = false
                -- Marca d'agua: so alerta criado a partir de quando o motor
                -- foi ligado. Sem isso o primeiro tique despacharia os 53 mil
                -- alertas historicos. Backfill por UPDATE foi descartado:
                -- reescrever 53 mil linhas estourou o statement_timeout no
                -- ensaio contra producao.
                AND created_at >= '2026-12-02T02:25:00Z'::timestamptz
              ORDER BY created_at
              LIMIT p_limit
                FOR UPDATE SKIP LOCKED
           )
    RETURNING a.id, a.type, a.severity, a.message,
              a.camera_id, a.camera_name, a."timestamp", a.user_id
  LOOP
    PERFORM net.http_post(
      url     := public.edge_function_url('process-automation-rules'),
      headers := public.edge_function_cron_headers(),
      body    := jsonb_build_object(
                   'alert', jsonb_build_object(
                     'id',          _a.id::text,
                     'type',        _a.type::text,
                     'severity',    _a.severity::text,
                     'message',     _a.message,
                     'camera_id',   _a.camera_id::text,
                     'camera_name', _a.camera_name,
                     'timestamp',   to_char(_a."timestamp" AT TIME ZONE 'UTC',
                                            'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
                     'user_id',     _a.user_id::text
                   )
                 ),
      timeout_milliseconds := 20000
    );
    _despachados := _despachados + 1;
  END LOOP;

  RETURN _despachados;
END;
$fn$;

COMMENT ON FUNCTION public.dispatch_pending_rule_alerts(integer) IS
  'Despacha alertas da fila para process-automation-rules. Claim antes do post: no maximo uma vez por alerta.';

-- Somente o cron (service_role) despacha; ninguem mais.
REVOKE ALL ON FUNCTION public.dispatch_pending_rule_alerts(integer) FROM public;
REVOKE ALL ON FUNCTION public.dispatch_pending_rule_alerts(integer) FROM anon;
REVOKE ALL ON FUNCTION public.dispatch_pending_rule_alerts(integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_pending_rule_alerts(integer) TO service_role;

-- A coluna nova nao muda a postura de RLS de alerts: as politicas de SELECT,
-- INSERT, UPDATE e DELETE sao por linha (auth.uid() = user_id) e valem para
-- todas as colunas. O dono le o proprio rules_processed_at e nada mais.
GRANT SELECT ON public.alerts TO authenticated;

-- Agendamento. A cada minuto, no mesmo padrao de
-- monitoring-center-dispatch-every-minute e evaluate-dwell-alerts.
-- 25 por tique = teto de 36 mil por dia, folgado para o volume real
-- (ti@promobrindes.com.br tem 993 alertas acumulados no total).
SELECT cron.unschedule('dispatch-pending-rule-alerts')
 WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'dispatch-pending-rule-alerts');

SELECT cron.schedule(
  'dispatch-pending-rule-alerts',
  '* * * * *',
  $$SELECT public.dispatch_pending_rule_alerts(25);$$
);

COMMIT;
