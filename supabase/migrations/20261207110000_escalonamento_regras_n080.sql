-- N-080 — Escalonamento automatico de alerta disparado por regra
--
-- Contexto: `escalation_ladder_minutes(profile, severity, level)` e
-- `escalation_profile_timing(profile)` (Ondas 117/238) ja existem e sao
-- IMMUTABLE — a regua e parametrizada por perfil e severidade, nao pela
-- origem do alerta. Ate agora so `escalate_stale_maintenance_alerts()` a
-- consultava, e so para `maintenance_alert_events` (cron jobid 46, 15/15 min).
--
-- O FAQ (docs/FAQ.md:154) promete "Escalonamento automatico" como parte de
-- criar uma regra, mas um alerta disparado por regra (que e o que o usuario
-- ve em /alerts) nunca subia de nivel: o unico degrau que existia era a
-- notificacao inicial do motor em `process-automation-rules`.
--
-- Desenho:
--   * `alerts` ganha `escalation_level` e `last_escalated_at`. O default 0 e
--     o nivel corrente de todo alerta ja existente — comportamento inalterado.
--   * `rule_alert_escalations` registra cada degrau com o motivo, no mesmo
--     formato de `maintenance_alert_escalations`.
--   * `escalate_stale_rule_alerts(p_limit)` aplica a MESMA regua (perfil
--     `operational`, que e o default das duas funcoes) e respeita o intervalo
--     minimo entre degraus de `escalation_profile_timing`.
--   * Somente alertas disparados por regra entram na escada: a fonte e a
--     existencia em `alerts` de `rules_processed_at` preenchido ou de no
--     minimo um `rule_execution` para aquele alerta. Alerta avulso nao sobe.
--   * Alerta de teste (`is_test`) fica fora: nao pode poluir o painel.
--   * Alerta lido (`is_read`) para de subir — leitura e a forma de
--     reconhecimento que o app tem hoje.

BEGIN;

ALTER TABLE public.alerts
  ADD COLUMN IF NOT EXISTS escalation_level SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_escalated_at TIMESTAMPTZ;

COMMENT ON COLUMN public.alerts.escalation_level IS
  'N-080: degrau da escada de escalonamento. 0 = notificacao inicial.';
COMMENT ON COLUMN public.alerts.last_escalated_at IS
  'N-080: instante do ultimo degrau; usado pelo intervalo minimo entre degraus.';

CREATE TABLE IF NOT EXISTS public.rule_alert_escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES public.alerts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  from_level SMALLINT NOT NULL,
  to_level SMALLINT NOT NULL,
  age_minutes NUMERIC NOT NULL,
  severity TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rule_alert_escalations_alert
  ON public.rule_alert_escalations (alert_id, created_at DESC);

COMMENT ON TABLE public.rule_alert_escalations IS
  'N-080: cada degrau que um alerta disparado por regra subiu, com o motivo.';

ALTER TABLE public.rule_alert_escalations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rule_alert_escalations_select_own" ON public.rule_alert_escalations;
CREATE POLICY "rule_alert_escalations_select_own"
  ON public.rule_alert_escalations
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- A escada so sobe por funcao SECURITY DEFINER; o cliente nunca escreve aqui.
GRANT SELECT ON public.rule_alert_escalations TO authenticated;

CREATE OR REPLACE FUNCTION public.escalate_stale_rule_alerts(p_limit INT DEFAULT 200)
RETURNS TABLE (alert_id UUID, previous_level SMALLINT, new_level SMALLINT, age_min NUMERIC)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r RECORD;
  i INT;
  v_required NUMERIC;
  v_target SMALLINT;
  v_age NUMERIC;
  v_min_step NUMERIC;
  v_since_step NUMERIC;
  v_profile CONSTANT TEXT := 'operational';
BEGIN
  FOR r IN
    SELECT a.id, a.user_id, a.severity::TEXT AS severity,
           a.escalation_level, a.last_escalated_at,
           EXTRACT(EPOCH FROM (now() - a.timestamp)) / 60.0 AS age_min
      FROM public.alerts a
     WHERE a.is_test IS NOT TRUE
       AND a.is_read IS NOT TRUE
       AND a.escalation_level < 3
       AND (
         a.rules_processed_at IS NOT NULL
         OR EXISTS (SELECT 1 FROM public.rule_executions re WHERE re.alert_id = a.id)
         OR EXISTS (SELECT 1 FROM public.rule_action_log rl WHERE rl.alert_id = a.id)
       )
     ORDER BY a.timestamp
     LIMIT GREATEST(p_limit, 1)
     FOR UPDATE OF a SKIP LOCKED
  LOOP
    v_age := r.age_min;
    v_target := r.escalation_level;

    -- Sobe tantos degraus quanto a idade permitir.
    FOR i IN 1..3 LOOP
      v_required := public.escalation_ladder_minutes(v_profile, r.severity, i);
      EXIT WHEN v_required IS NULL OR v_age < v_required;
      v_target := i::SMALLINT;
    END LOOP;

    CONTINUE WHEN v_target <= r.escalation_level;

    -- Intervalo minimo entre degraus (mesma regra da escada de manutencao).
    SELECT t.min_step_minutes INTO v_min_step
      FROM public.escalation_profile_timing(v_profile) t;

    IF r.last_escalated_at IS NOT NULL THEN
      v_since_step := EXTRACT(EPOCH FROM (now() - r.last_escalated_at)) / 60.0;
      CONTINUE WHEN v_min_step IS NOT NULL AND v_since_step < v_min_step;
    END IF;

    -- Um degrau por execucao: a escada tem que ser observavel.
    v_target := LEAST(r.escalation_level + 1, v_target);

    UPDATE public.alerts
       SET escalation_level = v_target,
           last_escalated_at = now()
     WHERE id = r.id;

    INSERT INTO public.rule_alert_escalations
      (alert_id, user_id, from_level, to_level, age_minutes, severity, reason)
    VALUES (
      r.id, r.user_id, r.escalation_level, v_target, ROUND(v_age, 1), r.severity,
      format('%s min sem leitura; degrau %s de 3 [perfil: %s]',
             ROUND(v_age, 1), v_target, v_profile)
    );

    alert_id := r.id;
    previous_level := r.escalation_level;
    new_level := v_target;
    age_min := ROUND(v_age, 1);
    RETURN NEXT;
  END LOOP;
END;
$$;

COMMENT ON FUNCTION public.escalate_stale_rule_alerts(INT) IS
  'N-080: aplica a escada de escalonamento aos alertas disparados por regra ainda nao lidos.';

REVOKE ALL ON FUNCTION public.escalate_stale_rule_alerts(INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.escalate_stale_rule_alerts(INT) FROM anon;

-- Mesmo caminho do job 46 (manutencao): cron a cada 15 minutos.
SELECT cron.unschedule('escalar-alertas-de-regra')
 WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'escalar-alertas-de-regra');

SELECT cron.schedule(
  'escalar-alertas-de-regra',
  '5-59/15 * * * *',
  $$SELECT public.escalate_stale_rule_alerts(200)$$
);

COMMIT;

-- ROLLBACK:
-- BEGIN;
--   SELECT cron.unschedule('escalar-alertas-de-regra');
--   DROP FUNCTION IF EXISTS public.escalate_stale_rule_alerts(INT);
--   DROP TABLE IF EXISTS public.rule_alert_escalations;
--   ALTER TABLE public.alerts DROP COLUMN IF EXISTS last_escalated_at,
--                           DROP COLUMN IF EXISTS escalation_level;
-- COMMIT;