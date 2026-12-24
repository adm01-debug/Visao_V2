-- Corrige check_relay_purge_watchdog: inseria em colunas que nao existem
--
-- A funcao nasceu em 20260723152212 e fazia
--   INSERT INTO public.alerts (user_id, type, severity, title, message, metadata)
-- mas a tabela public.alerts tem apenas
--   id, camera_id, camera_name, type, severity, message, timestamp, is_read,
--   thumbnail, created_at, user_id, is_test, rules_processed_at
--
-- Resultado em producao: o cron 'relay-purge-watchdog' (jobid 55, a cada 6h)
-- falhava com "column \"title\" of relation \"alerts\" does not exist". Como a
-- funcao so alerta quando a purga do relay para ha mais de 36h, o vigia nunca
-- cumpriu o papel: se a purga travasse, ninguem seria avisado.
--
-- A migration preserva a intencao original (avisar todo admin), grava o texto
-- no campo `message` e mantem os dados de diagnostico em JSONB dentro de
-- `thumbnail`, que e a unica coluna jsonb tolerante da tabela.

BEGIN;

CREATE OR REPLACE FUNCTION public.check_relay_purge_watchdog()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  last_run timestamptz;
  hours_since numeric;
  already_alerted boolean;
BEGIN
  SELECT max(executed_at) INTO last_run FROM public.agent_relay_purge_runs;

  IF last_run IS NULL THEN
    hours_since := 999;
  ELSE
    hours_since := EXTRACT(EPOCH FROM (now() - last_run)) / 3600.0;
  END IF;

  IF hours_since < 36 THEN
    RETURN;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.alerts
     WHERE type = 'relay_purge_stalled'
       AND created_at > now() - interval '12 hours'
  ) INTO already_alerted;

  IF already_alerted THEN
    RETURN;
  END IF;

  INSERT INTO public.alerts (user_id, camera_name, type, severity, message, timestamp, thumbnail)
  SELECT
    ur.user_id,
    'Sistema',
    'relay_purge_stalled',
    'high',
    format(
      'Purga de tarefas de relay parada: a ultima execucao foi ha %s horas. Verifique se o pg_cron esta ativo (job purge-agent-relay-tasks).',
      round(hours_since, 1)
    ),
    now(),
    jsonb_build_object(
      'last_run',
      last_run,
      'hours_since',
      round(hours_since, 1),
      'job_name',
      'purge-agent-relay-tasks'
    )::text
  FROM public.user_roles ur
  WHERE ur.role = 'admin';
END;
$$;

REVOKE ALL ON FUNCTION public.check_relay_purge_watchdog() FROM PUBLIC, anon, authenticated;

COMMIT;

-- ROLLBACK:
-- Restaura a versao de 20260723152212 (que falha em execucao porque cita
-- colunas inexistentes). Nao ha motivo para reverter, mas o corpo original
-- esta em supabase/migrations/20260723152212_f1fb73ae-411a-4be8-bb9c-7dc8e7dd67a5.sql.
