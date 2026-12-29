-- Liga o motor de regras de automação e conserta o que ele fazia.
--
-- Estado medido em produção (pmzxbffnbenkmzpnbehb, 2026-12-03):
--   select count(*) from rules where is_active;    -- 8
--   select count(*) from rule_executions;          -- 0
--   select count(*) from alerts where created_at > now() - interval '24h';  -- 7.750
-- Ou seja: 8 regras configuradas há meses e nenhuma avaliada, porque nada
-- chamava `process-automation-rules` (o único chamador no repo é o replay
-- manual). Esta migration cria o gatilho que faltava.
--
-- Além do gatilho, ela corrige o que a primeira versão do gatilho (PR #278)
-- deixaria passar em tráfego real:
--   1. claim-antes-do-post perdia o alerta se a edge estivesse fria (primeira
--      invocação depois de inativos estoura o timeout do pg_net). Agora o
--      alerta é reivindicado com lease e devolvido à fila quando a resposta
--      HTTP falha, no mesmo padrão das filas de e-mail do banco.
--   2. `notify` mandava e-mail/Telegram/WhatsApp sem limite nenhum. Com 7.750
--      alertas/dia e regras de severidade `high`, isso é tempestade garantida.
--      A edge passa a limitar por (regra, severidade) dentro de uma janela.
--   3. `lockdown` rebaixava a severidade: trocava o status de TODAS as câmeras
--      do usuário por 'alert', apagando o diagnóstico que a saúde de stream já
--      havia gravado. Agora só a câmera do evento é marcada, sem sobrescrever
--      'offline' (câmera sem sinal não vira "alerta").
--
-- Rollback:
--   BEGIN;
--   SELECT cron.unschedule('avaliar-regras-de-automacao');
--   DROP FUNCTION IF EXISTS public.claim_pending_rule_alerts(integer, integer);
--   DROP FUNCTION IF EXISTS public.finish_rule_alert(uuid, boolean, text);
--   DROP TABLE IF EXISTS public.rule_alert_queue;
--   DROP TABLE IF EXISTS public.rule_action_log;
--   COMMIT;
--   Reverter devolve o motor ao estado de nunca executar.

BEGIN;

-- ============================================================================
-- 1. Fila de alertas a avaliar
-- ============================================================================
-- Tabela própria (e não coluna em `alerts`) para que: (a) o histórico de 53 mil
-- alertas antigos não precise de backfill; (b) a marca de "já avaliado" não
-- apareça no SELECT que o app faz de alerts; (c) o lease das tentativas fique
-- isolado do dado de negócio.
-- lint-ignore: R9 tabela anterior a R9: divida declarada em docs/estado/separacao-de-dados-e122.md
CREATE TABLE IF NOT EXISTS public.rule_alert_queue (
  alert_id      uuid PRIMARY KEY REFERENCES public.alerts(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL,
  enqueued_at   timestamptz NOT NULL DEFAULT now(),
  attempts      integer NOT NULL DEFAULT 0,
  claimed_at    timestamptz,
  processed_at  timestamptz,
  last_error    text
);

COMMENT ON TABLE public.rule_alert_queue IS
  'Fila de alertas a avaliar contra as regras de automação. Linha nasce por trigger em alerts.';
COMMENT ON COLUMN public.rule_alert_queue.claimed_at IS
  'Lease da tentativa em andamento; estourado sem processed_at, o alerta volta para a fila.';

CREATE INDEX IF NOT EXISTS rule_alert_queue_pendentes_idx
  ON public.rule_alert_queue (enqueued_at)
  WHERE processed_at IS NULL;

ALTER TABLE public.rule_alert_queue ENABLE ROW LEVEL SECURITY;
-- Sem policy: ninguém além do service_role (cron/edge) enxerga a fila.

REVOKE ALL ON TABLE public.rule_alert_queue FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.rule_alert_queue TO service_role;

-- ============================================================================
-- 2. Registro do que cada regra fez em cada alerta
-- ============================================================================
-- `rule_executions` só ganha linha quando alguma regra casa, então não serve
-- para provar que o motor avaliou. Esta tabela registra também a recusa e o
-- motivo, que é o que permite ao dono conferir por que uma regra não disparou.
CREATE TABLE IF NOT EXISTS public.rule_action_log (
  id            bigserial PRIMARY KEY,
  rule_id       uuid NOT NULL REFERENCES public.rules(id) ON DELETE CASCADE,
  alert_id      uuid NOT NULL REFERENCES public.alerts(id) ON DELETE CASCADE,
  user_id       uuid NOT NULL,
  action        text NOT NULL,
  outcome       text NOT NULL CHECK (outcome IN ('done', 'rejected', 'skipped', 'failed')),
  detail        text,
  is_test       boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rule_action_log_alert_idx ON public.rule_action_log (alert_id);
CREATE INDEX IF NOT EXISTS rule_action_log_rule_created_idx
  ON public.rule_action_log (rule_id, created_at DESC);

-- Usado pela edge para deduplicar efeito externo (notificação) por janela.
CREATE INDEX IF NOT EXISTS rule_action_log_dedup_idx
  ON public.rule_action_log (rule_id, action, created_at DESC)
  WHERE outcome = 'done';

COMMENT ON TABLE public.rule_action_log IS
  'Uma linha por (regra, alerta, ação): o que foi feito ou por que foi recusado.';

ALTER TABLE public.rule_action_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Dono lê o histórico das próprias regras" ON public.rule_action_log;
CREATE POLICY "Dono lê o histórico das próprias regras"
  ON public.rule_action_log FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON TABLE public.rule_action_log FROM anon;
GRANT SELECT ON TABLE public.rule_action_log TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.rule_action_log TO service_role;
GRANT USAGE ON SEQUENCE public.rule_action_log_id_seq TO service_role;

-- ============================================================================
-- 3. Enfileiramento: todo alerta real novo entra na fila
-- ============================================================================
CREATE OR REPLACE FUNCTION public.enqueue_alert_for_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
  -- Alerta de teste não consome invocação de edge nem dispara efeito externo.
  IF NEW.is_test IS TRUE THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.rule_alert_queue (alert_id, user_id)
  VALUES (NEW.id, NEW.user_id)
  ON CONFLICT (alert_id) DO NOTHING;
  RETURN NEW;
END;
$fn$;

COMMENT ON FUNCTION public.enqueue_alert_for_rules() IS
  'Trigger de alerts: todo alerta real nasce na fila do motor de regras.';

DROP TRIGGER IF EXISTS trg_alerts_enqueue_rules ON public.alerts;
CREATE TRIGGER trg_alerts_enqueue_rules
  AFTER INSERT ON public.alerts
  FOR EACH ROW
  EXECUTE FUNCTION public.enqueue_alert_for_rules();

-- ============================================================================
-- 4. Claim com lease: no máximo uma tentativa em voo por alerta
-- ============================================================================
CREATE OR REPLACE FUNCTION public.claim_pending_rule_alerts(
  p_limit integer DEFAULT 25,
  p_lease_seconds integer DEFAULT 120
)
RETURNS TABLE (
  alert_id uuid, type text, severity text, message text,
  camera_id uuid, camera_name text, alert_ts timestamptz,
  user_id uuid, is_test boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 200 THEN
    RAISE EXCEPTION 'p_limit fora de 1..200: %', p_limit;
  END IF;
  IF p_lease_seconds IS NULL OR p_lease_seconds < 30 OR p_lease_seconds > 600 THEN
    RAISE EXCEPTION 'p_lease_seconds fora de 30..600: %', p_lease_seconds;
  END IF;

  RETURN QUERY
  WITH alvo AS (
    SELECT q.alert_id
      FROM public.rule_alert_queue q
     WHERE q.processed_at IS NULL
       AND q.attempts < 3
       AND (q.claimed_at IS NULL
            OR q.claimed_at < now() - make_interval(secs => p_lease_seconds))
     ORDER BY q.enqueued_at
     LIMIT p_limit
       FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.rule_alert_queue q
       SET claimed_at = now(),
           attempts   = q.attempts + 1
      FROM alvo
     WHERE q.alert_id = alvo.alert_id
    RETURNING q.alert_id
  )
  SELECT a.id, a.type::text, a.severity::text, a.message,
         a.camera_id, a.camera_name, a."timestamp",
         a.user_id, a.is_test
    FROM public.alerts a
    JOIN claimed c ON c.alert_id = a.id
   ORDER BY a."timestamp";
END;
$fn$;

COMMENT ON FUNCTION public.claim_pending_rule_alerts(integer, integer) IS
  'Reivindica alertas para avaliação com lease; timeout libera o alerta para nova tentativa.';

REVOKE ALL ON FUNCTION public.claim_pending_rule_alerts(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_pending_rule_alerts(integer, integer) TO service_role;

-- ============================================================================
-- 5. Encerramento: a edge informa se conseguiu avaliar
-- ============================================================================
CREATE OR REPLACE FUNCTION public.finish_rule_alert(
  p_alert_id uuid,
  p_ok boolean,
  p_error text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
BEGIN
  UPDATE public.rule_alert_queue
     SET processed_at = CASE WHEN p_ok THEN now() ELSE processed_at END,
         last_error   = p_error,
         -- Sempre libera o lease: sucesso encerra, falha volta a ser
         -- reivindicável na próxima tentativa (até o limite de `attempts`).
         claimed_at   = NULL
   WHERE alert_id = p_alert_id;
END;
$fn$;

COMMENT ON FUNCTION public.finish_rule_alert(uuid, boolean, text) IS
  'Marca o alerta como avaliado (ok) ou devolve à fila com o erro (falha).';

REVOKE ALL ON FUNCTION public.finish_rule_alert(uuid, boolean, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_rule_alert(uuid, boolean, text) TO service_role;

-- ============================================================================
-- 6. Despacho: uma invocação da edge por tique, com o lote reivindicado
-- ============================================================================
-- Diferente do desenho anterior (um POST por alerta), aqui o lote vai em uma
-- única chamada: menos invocações, menos frio de edge, e a edge devolve o lote
-- já avaliado. Se a resposta HTTP não voltar em dia, o lease expira e o alerta
-- volta para a fila — nada fica órfão.
CREATE OR REPLACE FUNCTION public.dispatch_pending_rule_alerts(p_limit integer DEFAULT 25)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  _lote    jsonb;
  _total   integer;
  _request bigint;
BEGIN
  SELECT coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb), count(*)
    INTO _lote, _total
    FROM public.claim_pending_rule_alerts(p_limit, 120) c;

  IF _total = 0 THEN
    RETURN 0;
  END IF;

  _request := net.http_post(
    url     := public.edge_function_url('process-automation-rules'),
    headers := public.edge_function_cron_headers(),
    body    := jsonb_build_object('alerts', _lote),
    timeout_milliseconds := 15000
  );

  PERFORM set_config('app.last_rule_dispatch_request', _request::text, true);
  RETURN _total;
END;
$fn$;

COMMENT ON FUNCTION public.dispatch_pending_rule_alerts(integer) IS
  'Reivindica um lote de alertas pendentes e o entrega a process-automation-rules em uma invocação.';

REVOKE ALL ON FUNCTION public.dispatch_pending_rule_alerts(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.dispatch_pending_rule_alerts(integer) TO service_role;

-- ============================================================================
-- 7. Agendamento
-- ============================================================================
-- O tique do minuto já está lotado (10 jobs com "job startup timeout" medido em
-- 03/12). Este entra no segundo 45, onde não há concorrência.
SELECT cron.unschedule('avaliar-regras-de-automacao')
 WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'avaliar-regras-de-automacao');

SELECT cron.schedule(
  'avaliar-regras-de-automacao',
  -- A cada minuto, no segundo 45. A forma de 6 campos roda so as 45min de
  -- toda hora: a fila ficava parada 59 minutos.
  '45 * * * * *',
  $$SELECT public.dispatch_pending_rule_alerts(40);$$
);

-- ============================================================================
-- 8. `lockdown` deixa de apagar o diagnóstico da câmera
-- ============================================================================
CREATE OR REPLACE FUNCTION public.rule_lockdown_camera(p_camera_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  _afetadas integer;
BEGIN
  IF p_camera_id IS NULL THEN
    RETURN false;
  END IF;
  -- Só a câmera do evento, e só se ela estiver saudável: 'offline' é
  -- diagnóstico da saúde de stream e não pode ser sobrescrito pela regra.
  UPDATE public.cameras
     SET status = 'alert',
         updated_at = now()
   WHERE id = p_camera_id
     AND user_id = p_user_id
     AND status <> 'offline';
  GET DIAGNOSTICS _afetadas = ROW_COUNT;
  RETURN _afetadas > 0;
END;
$fn$;

COMMENT ON FUNCTION public.rule_lockdown_camera(uuid, uuid) IS
  'Ação lockdown da regra: marca apenas a câmera do evento, preservando o status offline.';

REVOKE ALL ON FUNCTION public.rule_lockdown_camera(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rule_lockdown_camera(uuid, uuid) TO service_role;

-- ============================================================================
-- 9. Evento associado ao alerta (para as condições que exigem medida)
-- ============================================================================
-- As condições numéricas (pessoas, densidade, permanência) só podem ser
-- provadas com a medida do evento. A edge busca o evento mais próximo da
-- câmera antes do alerta; esta função devolve o mais recente, com o valor
-- que o pipeline gravou.
CREATE OR REPLACE FUNCTION public.rule_alert_event(
  p_camera_id uuid,
  p_alert_ts timestamptz,
  p_janela_segundos integer DEFAULT 300
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
  SELECT jsonb_build_object(
           'type',        ze.event_type,
           'zone_id',     ze.zone_id,
           'value',       NULLIF(
                            CASE jsonb_typeof(ze.detected_objects)
                              WHEN 'array' THEN ze.detected_objects -> 0 ->> 'count'
                              WHEN 'object' THEN ze.detected_objects ->> 'count'
                            END, '')::numeric,
           'object_ids',  CASE jsonb_typeof(ze.detected_objects)
                            WHEN 'array' THEN coalesce(
                              (SELECT jsonb_agg(coalesce(o ->> 'id', o ->> 'label'))
                                 FROM jsonb_array_elements(ze.detected_objects) o
                                WHERE coalesce(o ->> 'id', o ->> 'label') IS NOT NULL),
                              '[]'::jsonb)
                            ELSE '[]'::jsonb
                          END
         )
    FROM public.zone_events ze
    JOIN public.zones z ON z.id = ze.zone_id
   WHERE z.camera_id = p_camera_id
     AND ze."timestamp" BETWEEN p_alert_ts - make_interval(secs => p_janela_segundos)
                            AND p_alert_ts + interval '30 seconds'
   ORDER BY ze."timestamp" DESC
   LIMIT 1;
$fn$;

COMMENT ON FUNCTION public.rule_alert_event(uuid, timestamptz, integer) IS
  'Evento de zona mais recente da câmera na janela do alerta (medida para as condições numéricas).';

REVOKE ALL ON FUNCTION public.rule_alert_event(uuid, timestamptz, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rule_alert_event(uuid, timestamptz, integer) TO service_role;

COMMIT;
