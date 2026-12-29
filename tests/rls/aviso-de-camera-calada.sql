-- Aviso de câmera que parou de enviar vídeo (20261229190000).
--
-- Prova: com uma câmera calada, a rotina avisa uma vez e não repete dentro do intervalo.
--
-- Roda em transação com ROLLBACK: não deixa usuário nem dado de teste.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a9000000-0000-4000-8000-000000000001', 'calada@example.invalid') ON CONFLICT (id) DO NOTHING;
INSERT INTO public.cameras (id, user_id, name, location) VALUES
  ('a9000000-0000-4000-8000-00000000000c', 'a9000000-0000-4000-8000-000000000001', 'Calada', 'Doca');
INSERT INTO public.camera_ingest_endpoints (user_id, camera_id, stream_key, protocol, status, last_publish_at)
VALUES ('a9000000-0000-4000-8000-000000000001', 'a9000000-0000-4000-8000-00000000000c',
        repeat('ab', 16), 'rtmp_push', 'idle', now() - interval '2 days');
DELETE FROM public.maintenance_alert_events WHERE routine = 'camera_ingest_publish';

DO $suite$
DECLARE
  r jsonb;
BEGIN
  r := public.detect_stale_ingest_publishers();
  IF r->>'severity' <> 'critical' OR (r->>'emitted')::int <> 1 THEN
    RAISE EXCEPTION 'FALHA câmera calada não gerou o aviso: %', r;
  END IF;
  r := public.detect_stale_ingest_publishers();
  IF (r->>'suppressed')::int <> 1 OR (r->>'emitted')::int <> 0 THEN
    RAISE EXCEPTION 'FALHA o aviso repetiu dentro do intervalo: %', r;
  END IF;
  RAISE NOTICE 'aviso-de-camera-calada: OK';
END
$suite$;

ROLLBACK;
