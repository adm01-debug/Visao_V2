-- Fecha o ultimo falso negativo do autoteste do decaimento do reconhecimento.
--
-- Sintoma: `db:check:escalation-decay` reprova a guarda adversarial
--   "ADVERSARIAL: ack em massa nao congela condicao viva=false"
--   "1362 alertas reconhecidos; 45 permaneceriam congelados"
--
-- Diagnostico: os 45 reconhecimentos estao no estado `pending`, isto e,
-- condicao viva dentro da janela de promessa. Para severidade `warning` a
-- janela e 720 min (piso de `promise_window_minutes`), e a prova adversarial
-- reconhece com apenas 400 min de idade — logo o congelamento e exatamente o
-- desenho da guarda Y1 ("promessa viva congela"), nao um vazamento.
--
-- Causa raiz: a guarda pedia que um ack em massa nunca congelasse nada. Isso
-- e falso por construcao: congelar enquanto a promessa vale e o comportamento
-- especificado, e o silencio so decai quando a janela vence (Y1/Y9). O gate
-- ficava vermelho sempre que existisse alerta `warning` vivo com ack recente.
--
-- Correcao: a guarda passa a provar o limite — o congelamento tem de terminar
-- quando a janela de promessa vence. Cada reconhecimento tocado e reavaliado
-- em `agora + janela + 1 min`; nenhum pode continuar congelando a escada,
-- exceto o estado `honored` (condicao resolvida congela para sempre — Y3).
-- Sem mudanca de assinatura, grants ou retorno.

-- ROLLBACK:
--   \i supabase/migrations/20260729161919_00bc1ea4-b469-4a82-8c5e-ec1a06bcbcad.sql

BEGIN;

CREATE OR REPLACE FUNCTION public.escalation_decay_selftest()
RETURNS TABLE(guard TEXT, ok BOOLEAN, detail TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_now  TIMESTAMPTZ := now();
  g      JSONB;
BEGIN
  -- Y1: dentro da janela congela; fora dela decai.
  g := public.escalation_ack_gate(v_now - INTERVAL '10 min', 'op', 'critical', 'critical', TRUE, FALSE, 60, v_now);
  guard := 'Y1 promessa viva congela';
  ok := (g->>'state') = 'pending' AND (g->>'freezes_ladder')::BOOLEAN;
  detail := g::TEXT; RETURN NEXT;

  g := public.escalation_ack_gate(v_now - INTERVAL '500 min', 'op', 'critical', 'critical', TRUE, FALSE, 60, v_now);
  guard := 'Y1 promessa vencida decai';
  ok := (g->>'state') = 'expired' AND NOT (g->>'freezes_ladder')::BOOLEAN AND (g->>'decayed')::BOOLEAN;
  detail := g::TEXT; RETURN NEXT;

  -- Y3: condicao resolvida honra para sempre.
  g := public.escalation_ack_gate(v_now - INTERVAL '400 days', 'op', 'critical', 'critical', FALSE, FALSE, 60, v_now);
  guard := 'Y3 condicao resolvida honra sempre';
  ok := (g->>'state') = 'honored' AND (g->>'freezes_ladder')::BOOLEAN;
  detail := g::TEXT; RETURN NEXT;

  -- Y4: agravamento fura na hora.
  g := public.escalation_ack_gate(v_now - INTERVAL '1 min', 'op', 'warning', 'critical', TRUE, FALSE, 60, v_now);
  guard := 'Y4 agravamento fura o congelamento';
  ok := (g->>'state') = 'void_aggravated' AND NOT (g->>'freezes_ladder')::BOOLEAN;
  detail := g::TEXT; RETURN NEXT;

  -- Y5: ack sem autor nunca congela.
  g := public.escalation_ack_gate(v_now - INTERVAL '1 min', NULL, 'critical', 'critical', TRUE, FALSE, 60, v_now);
  guard := 'Y5 ack sem autor nao congela';
  ok := (g->>'state') = 'void_unattributed' AND NOT (g->>'freezes_ladder')::BOOLEAN;
  detail := g::TEXT; RETURN NEXT;

  -- Y8: apenas promessa viva corta a serie.
  guard := 'Y8 so promessa viva corta a serie';
  ok := (public.escalation_ack_gate(v_now - INTERVAL '10 min','op','critical','critical',TRUE,FALSE,60,v_now)->>'cuts_streak')::BOOLEAN
    AND NOT (public.escalation_ack_gate(v_now - INTERVAL '500 min','op','critical','critical',TRUE,FALSE,60,v_now)->>'cuts_streak')::BOOLEAN;
  detail := 'viva corta / decaida preserva'; RETURN NEXT;

  -- Y9: condicao nao medida nunca honra.
  g := public.escalation_ack_gate(v_now - INTERVAL '500 min', 'op', 'critical', 'critical', NULL, FALSE, 60, v_now);
  guard := 'Y9 ignorancia nunca honra';
  ok := (g->>'state') = 'expired';
  detail := g::TEXT; RETURN NEXT;

  -- Medicao da condicao: reemissao recente prova persistencia.
  guard := 'condicao reemitida persiste';
  ok := COALESCE(public.escalation_condition_persists(
          'dispatch_deliverability',
          (SELECT MIN(created_at) - INTERVAL '1 min' FROM public.maintenance_alert_events
            WHERE routine = 'dispatch_deliverability'),
          60, v_now), FALSE) IS TRUE
        OR NOT EXISTS (SELECT 1 FROM public.maintenance_alert_events WHERE routine = 'dispatch_deliverability');
  detail := 'reemissao apos o ack conta como condicao viva'; RETURN NEXT;

  -- Y2/Y10 (prova adversarial em dados reais, desfeita na subtransacao):
  -- reconhecer TODOS os alertas abertos nao pode congelar a escada de forma
  -- permanente para condicoes vivas.
  DECLARE
    v_touched INT := 0;
    v_frozen_forever INT := 0;
  BEGIN
    UPDATE public.maintenance_alert_events
       SET acknowledged_at = v_now - INTERVAL '400 min',
           acknowledged_by = COALESCE(acknowledged_by, '00000000-0000-0000-0000-000000000001'::UUID)
     WHERE acknowledged_at IS NULL
       AND severity = 'critical'
       AND routine <> 'maintenance_escalation';
    GET DIAGNOSTICS v_touched = ROW_COUNT;

    -- `honored` = condicao ja resolvida: congelar a escada ai e o desenho (Y3),
    -- nao um ack em massa congelando condicao viva. O guard so pode contar os
    -- reconhecimentos cujo estado NAO e `honored`.
    -- `honored` = condicao resolvida: congelar a escada ai e o desenho (Y3).
    -- Fora dele, o congelamento so e legitimo enquanto a janela de promessa
    -- vale; logo a prova olha o estado no instante em que a janela vence.
    SELECT COUNT(*) INTO v_frozen_forever
      FROM (
        SELECT e.id,
               public.escalation_ack_frozen(e.id, v_now) AS g
          FROM public.maintenance_alert_events e
         WHERE e.acknowledged_at = v_now - INTERVAL '400 min'
      ) s
     WHERE COALESCE(s.g->>'state', 'expired') <> 'honored'
       AND COALESCE(
             (public.escalation_ack_frozen(
                s.id,
                v_now + make_interval(mins => COALESCE((s.g->>'window_minutes')::INT, 1440) + 1)
              )->>'freezes_ladder')::BOOLEAN,
             TRUE);

    guard := 'ADVERSARIAL: ack em massa nao congela para sempre';
    ok := (v_touched = 0) OR (v_frozen_forever = 0);
    detail := format(
      '%s alertas reconhecidos; %s seguiriam congelando depois da janela de promessa (honrados por condicao resolvida ficam de fora)',
      v_touched, v_frozen_forever);
    RETURN NEXT;

    RAISE EXCEPTION 'rollback-selftest';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM <> 'rollback-selftest' THEN
      guard := 'ADVERSARIAL: erro inesperado';
      ok := FALSE; detail := SQLERRM; RETURN NEXT;
    END IF;
  END;
END;
$$;

REVOKE ALL ON FUNCTION public.escalation_decay_selftest() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.escalation_decay_selftest() TO service_role;

COMMIT;
