\set ON_ERROR_STOP on
-- Desfazer de 20270101060000_e484_camera_desarmada_nao_avisa (mesma migration que 20261230200000, renumerada).
--
-- Aquela migration passou `fanout_alert_notifications` (e-mail/WhatsApp) e
-- `push_alert_dispatch` (push) a so avisarem quando a camera esta armada.
-- Desfazer devolve as duas ao corpo anterior, que avisa sempre.
--
-- ATENCAO: desfazer aqui volta o defeito E484 — a camera que o operador
-- desarmou na tela recomeca a mandar alerta. Quem desliga a camera passa a
-- receber aviso dela de novo, e desligar deixa de ser confiavel.
--
-- Os dois corpos abaixo foram copiados de:
--   fanout_alert_notifications -> 20260725161713_c6fa4b96-..., linhas 83-143
--   push_alert_dispatch        -> 20261208234100_web_push_dispatch_trigger.sql
-- conferidos byte a byte contra pg_get_functiondef em producao
-- (md5 do prosrc: 2001a251dc8e419ee1e880e2fba90aa1 e
--  53ddf0f98977aca6bdac8a0761a633f1).
--
-- `camera_esta_armada` NAO e removida: sem chamador ela nao tem efeito, e
-- deixa-la evita que um rollback parcial derrube os gatilhos que a citam.

BEGIN;
CREATE OR REPLACE FUNCTION public.fanout_alert_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_camera_name TEXT;
  v_owner UUID;
  v_local_time TEXT;
  v_severity_rank INT;
  v_min_rank INT;
  r RECORD;
  v_msg TEXT;
  v_subject TEXT;
  v_wa TEXT;
BEGIN
  IF NEW.is_test THEN
    RETURN NEW;
  END IF;

  SELECT name, user_id INTO v_camera_name, v_owner FROM public.cameras WHERE id = NEW.camera_id;
  IF v_owner IS NULL THEN
    RETURN NEW;
  END IF;

  v_local_time := to_char(timezone('America/Sao_Paulo', NEW.triggered_at), 'DD/MM/YYYY HH24:MI:SS');
  v_severity_rank := CASE NEW.severity WHEN 'low' THEN 1 WHEN 'medium' THEN 2 WHEN 'high' THEN 3 WHEN 'critical' THEN 4 END;

  v_subject := format('[%s] %s — %s', upper(NEW.severity::text), COALESCE(v_camera_name,'Câmera'), NEW.title);
  v_msg := format(E'🚨 Incidente detectado\n\nCâmera: %s\nHorário: %s (Brasília)\nSeveridade: %s\nEvento: %s\n%s',
                   COALESCE(v_camera_name,'—'),
                   v_local_time,
                   upper(NEW.severity::text),
                   NEW.title,
                   COALESCE(E'\nDetalhes: '||NEW.description, ''));

  FOR r IN
    SELECT * FROM public.notification_recipients
    WHERE user_id = v_owner AND active = TRUE
  LOOP
    v_min_rank := CASE r.min_severity WHEN 'low' THEN 1 WHEN 'medium' THEN 2 WHEN 'high' THEN 3 WHEN 'critical' THEN 4 END;
    IF v_severity_rank < v_min_rank THEN
      CONTINUE;
    END IF;

    IF 'email' = ANY(r.channels) AND r.email IS NOT NULL THEN
      INSERT INTO public.notification_dispatches(user_id, alert_id, recipient_id, channel, severity, camera_id, camera_name, subject, message, destination, status)
      VALUES (v_owner, NEW.id, r.id, 'email', NEW.severity, NEW.camera_id, v_camera_name, v_subject, v_msg, r.email, 'pending');
    END IF;

    IF 'whatsapp' = ANY(r.channels) AND r.whatsapp_phone IS NOT NULL THEN
      v_wa := 'https://wa.me/' || regexp_replace(r.whatsapp_phone, '\D','','g') || '?text=' || replace(replace(replace(v_msg, ' ', '%20'), E'\n', '%0A'), '#', '%23');
      INSERT INTO public.notification_dispatches(user_id, alert_id, recipient_id, channel, severity, camera_id, camera_name, subject, message, wa_link, destination, status)
      VALUES (v_owner, NEW.id, r.id, 'whatsapp', NEW.severity, NEW.camera_id, v_camera_name, v_subject, v_msg, v_wa, r.whatsapp_phone, 'pending');
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

-- push_alert_dispatch: corpo de 20261208234100_web_push_dispatch_trigger.sql, linhas 29-56
CREATE OR REPLACE FUNCTION public.push_alert_dispatch(_alert_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.alerts a
     WHERE a.id = _alert_id
       AND a.severity IN ('high', 'critical')
       AND coalesce(a.is_test, false) = false
  ) THEN
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := public.edge_function_url('push-notify'),
    headers := public.edge_function_cron_headers()
               || public.edge_function_cron_extra_headers('push-notify'),
    body := jsonb_build_object('alertId', _alert_id),
    timeout_milliseconds := 10000
  );
EXCEPTION WHEN OTHERS THEN
  -- Push e melhor-esforco: nunca faz o INSERT do alerta falhar.
  RAISE WARNING 'push_alert_dispatch falhou para %: %', _alert_id, SQLERRM;
END
$function$;

COMMIT;
