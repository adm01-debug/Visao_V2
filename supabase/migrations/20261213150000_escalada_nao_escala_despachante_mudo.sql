-- Despachante mudo deixa de gerar critical em loop.
--
-- Causa raiz (medida em producao em 2026-12-13):
--   * `assess_dispatch_deliverability()` abre um `warning`
--     `dispatch_deliverability` quando nenhum canal externo esta configurado
--     (Telegram/Resend/push). O problema real e de configuracao, e o warning
--     existe para aparecer no painel e no gate.
--   * `escalate_stale_maintenance_alerts()` escalava esse warning como
--     qualquer outro. A partir do nivel 2 ela cria um `critical`
--     `maintenance_escalation` -- mas a escada usa o proprio despachante para
--     avisar alguem: se ele esta mudo, o critical nasce sem poder ser entregue
--     e o cron `escalate-stale-maintenance-alerts` (a cada 15 min) reconstrói o
--     ciclo.
--   * Medido: nenhum `maintenance_escalation` aberto agora, mas o warning do
--     despachante esta aberto e sera escalado quando passar a carencia; o gate
--     `npm run db:check:maintenance-dispatch` cobra exatamente isso.
--
-- Relacao com a #594 (mesmo dia): a #594 corrigiu os dois incidentes fantasma
-- -- particionamento desativado e despachante mudo. A parte do particionamento
-- foi superada pela #607 (`20261213140000`), que trata a causa (a rotina so e
-- cobrada quando tem como agir) em vez de aposentar a rotina por tabela. A
-- parte do despachante e esta migration: corpo de
-- `escalate_stale_maintenance_alerts()` identico ao de producao, conferido
-- byte a byte, mais uma linha de WHERE. Nada mais da #594 fica de fora.
--
-- Correcao:
--   1. `dispatch_deliverability*` sai da escada de escalada. O `warning`
--      original continua sendo emitido, visivel no painel e cobrado pelo gate:
--      o problema de configuracao nao some, so para de gerar critical que
--      ninguem consegue entregar.
--   2. Um `critical` `maintenance_escalation` que ja exista com origem em
--      `dispatch_deliverability` e reconhecido (`acknowledged_at`), nunca
--      apagado -- o historico fica.
--
-- rollback:
--   \i supabase/migrations/20261212233000_tique_do_minuto_consolidado.sql
--   (ou reaplicar a versao anterior de `escalate_stale_maintenance_alerts`)
--   UPDATE public.maintenance_alert_events SET acknowledged_at = NULL
--    WHERE routine = 'maintenance_escalation'
--      AND COALESCE(detail->>'source_routine','') LIKE 'dispatch_deliverability%';

BEGIN;
SET LOCAL statement_timeout = '60s';

UPDATE public.maintenance_alert_events e
   SET acknowledged_at = now()
 WHERE e.routine = 'maintenance_escalation'
   AND e.acknowledged_at IS NULL
   AND COALESCE(e.detail->>'source_routine', '') LIKE 'dispatch_deliverability%';

CREATE OR REPLACE FUNCTION public.escalate_stale_maintenance_alerts()
 RETURNS TABLE(escalated_alert_id uuid, previous_level smallint, new_level smallint, age_min numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r               RECORD;
  v_age           NUMERIC;
  v_target        SMALLINT;
  v_next          SMALLINT;
  v_ceiling       SMALLINT;
  v_required      NUMERIC;
  v_delivered     BOOLEAN;
  v_since_step    NUMERIC;
  v_profile       TEXT;
  v_min_step      NUMERIC;
  v_grace         NUMERIC;
  v_anchor_mode   TEXT;
  v_anchor_at     TIMESTAMPTZ;
  v_streak_level  SMALLINT;
  v_streak_rows   INT;
  v_from          SMALLINT;
  v_anchored      BOOLEAN;
  v_gate          JSONB;
  v_ack_state     TEXT;
BEGIN
  IF NOT pg_try_advisory_lock(hashtext('escalate_stale_maintenance_alerts')) THEN
    RETURN;
  END IF;

  FOR r IN
    SELECT e.id,
           e.routine,
           e.severity,
           e.created_at,
           e.acknowledged_at,
           e.escalation_level,
           e.last_escalated_at,
           EXISTS (
             SELECT 1 FROM public.maintenance_alert_dispatches d
              WHERE d.alert_id = e.id AND d.status = 'sent'
           ) AS delivered
      FROM public.maintenance_alert_events e
     WHERE e.routine <> 'maintenance_escalation'
       AND e.routine NOT LIKE 'dispatch_deliverability%'
       -- o despachante mudo e medido pelo proprio despachante: escalar o
       -- alerta dele produz critical que nenhum canal consegue entregar
       AND e.created_at > now() - INTERVAL '90 days'
       AND e.escalation_level < CASE WHEN e.severity = 'critical' THEN 3 ELSE 2 END
     ORDER BY e.created_at
     FOR UPDATE OF e SKIP LOCKED
  LOOP
    -- Onda 249 (Y1) — reconhecer congela por PRAZO, nao para sempre.
    v_ack_state := 'none';
    IF r.acknowledged_at IS NOT NULL THEN
      v_gate := public.escalation_ack_frozen(r.id, now());
      v_ack_state := COALESCE(v_gate->>'state', 'none');
      IF COALESCE((v_gate->>'freezes_ladder')::BOOLEAN, TRUE) THEN
        CONTINUE;   -- promessa viva (ou condicao resolvida): escada parada
      END IF;
    END IF;

    v_profile := public.escalation_profile_for(r.routine);
    SELECT t.min_step_minutes, t.undelivered_grace_minutes, t.anchor_mode
      INTO v_min_step, v_grace, v_anchor_mode
      FROM public.escalation_profile_timing(v_profile) t;

    v_delivered := r.delivered;
    v_ceiling := CASE WHEN r.severity = 'critical' THEN 3 ELSE 2 END;
    v_anchored := FALSE;
    v_from := r.escalation_level;
    v_age := GREATEST(0, EXTRACT(EPOCH FROM (now() - r.created_at)) / 60.0);

    -- O3/O4/O5 + Y8 — a ancora corta a serie apenas em reconhecimentos que
    -- AINDA congelam. Um ack decaido que cortasse a serie apagaria a memoria
    -- do degrau ja atingido: seria a Y2 burlada pela porta dos fundos.
    IF v_anchor_mode = 'streak' THEN
      WITH cut AS (
        SELECT COALESCE(MAX(e.created_at), '-infinity'::TIMESTAMPTZ) AS ack_created_at
          FROM public.maintenance_alert_events e
         WHERE e.routine = r.routine
           AND e.acknowledged_at IS NOT NULL
           AND COALESCE((public.escalation_ack_frozen(e.id, now())->>'freezes_ladder')::BOOLEAN, FALSE)
      )
      SELECT MIN(e.created_at), COALESCE(MAX(e.escalation_level), 0), COUNT(*)
        INTO v_anchor_at, v_streak_level, v_streak_rows
        FROM public.maintenance_alert_events e, cut
       WHERE e.routine = r.routine
         AND e.created_at > cut.ack_created_at
         AND NOT COALESCE(
               (public.escalation_ack_frozen(e.id, now())->>'freezes_ladder')::BOOLEAN, FALSE);

      IF v_anchor_at IS NOT NULL THEN
        v_anchored := TRUE;
        -- Y7 — a idade nao e reancorada pelo ack; segue a serie da condicao.
        v_age := GREATEST(0, EXTRACT(EPOCH FROM (now() - v_anchor_at)) / 60.0);
        -- Y2 — nunca rebaixa: parte do maior degrau ja alcancado na serie.
        v_from := GREATEST(r.escalation_level, v_streak_level);
      END IF;
    END IF;

    v_target := 0;
    FOR i IN 1..v_ceiling LOOP
      v_required := public.escalation_ladder_minutes(v_profile, r.severity, i);
      IF v_required IS NULL THEN EXIT; END IF;
      IF NOT v_delivered AND i = 1 THEN
        v_required := LEAST(v_required, v_grace);
      END IF;
      IF v_age >= v_required THEN v_target := i::SMALLINT; ELSE EXIT; END IF;
    END LOOP;

    IF v_target <= v_from THEN CONTINUE; END IF;

    -- Y6 — ack decaido NAO zera o cooldown entre degraus.
    v_since_step := CASE
      WHEN r.last_escalated_at IS NULL THEN NULL
      ELSE EXTRACT(EPOCH FROM (now() - r.last_escalated_at)) / 60.0
    END;
    IF v_since_step IS NOT NULL AND v_since_step < v_min_step THEN CONTINUE; END IF;

    v_next := LEAST(v_from + 1, v_target, v_ceiling)::SMALLINT;
    IF v_next <= r.escalation_level THEN CONTINUE; END IF;

    UPDATE public.maintenance_alert_events
       SET escalation_level = v_next,
           last_escalated_at = now()
     WHERE id = r.id;

    INSERT INTO public.maintenance_alert_escalations AS mae
      (alert_id, from_level, to_level, age_minutes, reason, emitted_alert, detail)
    VALUES (
      r.id, r.escalation_level, v_next, ROUND(v_age, 1),
      format('%s min sem tratamento; %s [perfil: %s%s%s]',
             ROUND(v_age, 1),
             CASE WHEN v_delivered THEN 'notificacao entregue' ELSE 'sem entrega confirmada' END,
             v_profile,
             CASE WHEN v_anchored THEN format('; ancora da condicao sobre %s linha(s)', v_streak_rows) ELSE '' END,
             CASE WHEN v_ack_state <> 'none' THEN format('; ack %s', v_ack_state) ELSE '' END),
      v_next >= 2,
      jsonb_build_object(
        'routine', r.routine,
        'severity', r.severity,
        'delivered', v_delivered,
        'profile', v_profile,
        'anchored_on_streak', v_anchored,
        'streak_rows', CASE WHEN v_anchored THEN v_streak_rows ELSE NULL END,
        'ack_state', v_ack_state
      )
    )
    ON CONFLICT ON CONSTRAINT maintenance_alert_escalations_step_key DO NOTHING;

    IF v_next >= 2 THEN
      INSERT INTO public.maintenance_alert_events (routine, severity, reason, detail, observed_at)
      VALUES (
        'maintenance_escalation',
        'critical',
        format('Alerta de %s sem tratamento ha %s min — nivel %s [perfil: %s%s]',
               r.routine, ROUND(v_age, 1), v_next, v_profile,
               CASE WHEN v_ack_state <> 'none' THEN format('; ack %s', v_ack_state) ELSE '' END),
        jsonb_build_object(
          'source_alert_id', r.id,
          'source_routine', r.routine,
          'source_severity', r.severity,
          'level', v_next,
          'age_minutes', ROUND(v_age, 1),
          'profile', v_profile,
          'anchored_on_streak', v_anchored,
          'ack_state', v_ack_state
        ),
        now()
      );
    END IF;

    escalated_alert_id := r.id;
    previous_level := r.escalation_level;
    new_level := v_next;
    age_min := ROUND(v_age, 1);
    RETURN NEXT;
  END LOOP;

  PERFORM pg_advisory_unlock(hashtext('escalate_stale_maintenance_alerts'));
END;
$function$;

COMMIT;
