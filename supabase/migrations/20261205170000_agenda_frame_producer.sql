-- ROLLBACK: `select cron.unschedule('frame-producer-tick');` e
-- `delete from public.internal_cron_secrets where name = 'frame_producer';`
-- Nenhum dado de negocio e criado ou alterado por esta migration, entao reverter
-- nao apaga nada em `camera_events`, `zone_events` ou `event_detections` --
-- apenas interrompe a geracao de novos frames.
BEGIN;

-- N-074: `process-frame` (deteccao, zonas, regras de perimetro/permanencia) nao
-- tinha chamador -- a deteccao so acontecia no navegador com a aba aberta.
-- A edge `frame-producer` puxa o snapshot e alimenta o pipeline.
--
-- Segredo proprio, porque o job roda sem chave de servico (mesmo desenho do
-- `onvif-event-puller` e do `timelapse-capture`).
INSERT INTO public.internal_cron_secrets (name, secret)
VALUES ('frame_producer', encode(gen_random_bytes(32), 'hex'))
ON CONFLICT (name) DO NOTHING;

-- A cada 5 minutos, 1 camera por rodada: a inferencia e cara e o limite da
-- edge e 5; rodando de 5 em 5 o ciclo completo de 5 cameras fecha em 25 min.
DO $jobs$
DECLARE
  v_cmd text;
BEGIN
  v_cmd := $cmd$
    SELECT net.http_post(
      url := public.edge_function_url('frame-producer'),
      headers := public.edge_function_cron_headers()
        || public.cron_internal_secret('frame_producer'),
      body := '{"limit": 1}'::jsonb,
      timeout_milliseconds := 55000
    );
  $cmd$;

  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'frame-producer-tick') THEN
    PERFORM cron.alter_job(
      (SELECT jobid FROM cron.job WHERE jobname = 'frame-producer-tick'),
      schedule => '*/5 * * * *',
      command => v_cmd
    );
  ELSE
    PERFORM cron.schedule('frame-producer-tick', '*/5 * * * *', v_cmd);
  END IF;
  RAISE NOTICE 'job frame-producer-tick agendado';
END
$jobs$;

COMMIT;