-- Onda 236 — Restaura `acknowledge_maintenance_alert` (regressao em producao).
--
-- A migration 20260726172747 criou a rotina com a UPDATE idempotente
-- (COALESCE em acknowledged_at/acknowledged_by). A versao hoje em producao
-- so valida o papel de admin e devolve `now()` sem gravar nada — nenhuma
-- migration do repositorio fez essa troca, foi drift direto em producao.
--
-- Efeito do bug: o botao "Reconhecer" no console de manutencao
-- (MaintenanceEscalationCard.tsx / useMaintenanceConsole.ts) responde
-- sucesso, mas acknowledged_at/acknowledged_by nunca sao gravados — a
-- escada de escalonamento (escalate_stale_maintenance_alerts /
-- escalation_ack_frozen) nunca ve o reconhecimento e continua escalando
-- alertas que o admin ja tratou.

-- ROLLBACK:
--   CREATE OR REPLACE FUNCTION public.acknowledge_maintenance_alert(_alert_id uuid)
--   RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
--   AS $function$ DECLARE v_when TIMESTAMPTZ; BEGIN IF auth.uid() IS NULL OR NOT
--   public.has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'apenas
--   administradores'; END IF; RETURN now(); END; $function$;
--   (nao recomendado — reintroduz o stub que nao reconhece nada)

BEGIN;

CREATE OR REPLACE FUNCTION public.acknowledge_maintenance_alert(_alert_id uuid)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_when TIMESTAMPTZ;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'apenas administradores podem reconhecer alertas de manutencao';
  END IF;

  -- Idempotente: reconhecer duas vezes preserva o primeiro dono e o primeiro
  -- carimbo — a metrica de tempo ate reconhecimento nao pode ser reescrita.
  UPDATE public.maintenance_alert_events
     SET acknowledged_at = COALESCE(acknowledged_at, now()),
         acknowledged_by = COALESCE(acknowledged_by, auth.uid())
   WHERE id = _alert_id
  RETURNING acknowledged_at INTO v_when;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'alerta % nao encontrado', _alert_id;
  END IF;

  RETURN v_when;
END;
$function$;

REVOKE ALL ON FUNCTION public.acknowledge_maintenance_alert(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acknowledge_maintenance_alert(uuid) TO authenticated;

COMMIT;
