-- Restaura os canais realtime do front (N-204).
--
-- Causa: `20260404183534_...` removeu alerts, analysis_history, recognition_logs
-- e vehicles da publication `supabase_realtime` e nada as readicionou. As
-- migrations seguintes (cameras, camera_events, ...) nao estao registradas em
-- `supabase_migrations.schema_migrations` (o schema real foi aplicado fora do
-- CLI), entao em producao a publication ficou com ZERO tabelas: todo hook
-- `supabase.channel(...).on('postgres_changes')` do front nunca recebia evento.
--
-- Aqui a lista e derivada do que o proprio front escuta, em vez de repetir o
-- histórico. `ADD TABLE` sem guarda quebra se a tabela ja estiver na publication,
-- por isso o bloco checa `pg_publication_tables` antes de cada adicao; a
-- migration e portanto idempotente.
--
-- REPLICA IDENTITY FULL e exigido nas tabelas cujo hook filtra por coluna na
-- propria query (o Postgres so envia os valores antigos quando a identidade e
-- FULL); sem ela o filtro do cliente descarta a linha e o evento se perde.

BEGIN;

ALTER TABLE public.alerts REPLICA IDENTITY FULL;
ALTER TABLE public.cameras REPLICA IDENTITY FULL;
ALTER TABLE public.camera_events REPLICA IDENTITY FULL;
ALTER TABLE public.zone_events REPLICA IDENTITY FULL;
ALTER TABLE public.test_mode_sessions REPLICA IDENTITY FULL;
ALTER TABLE public.rule_executions REPLICA IDENTITY FULL;

DO $$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'alerts',
    'analysis_history',
    'camera_events',
    'camera_health_state',
    'camera_schedules',
    'cameras',
    'event_alerts',
    'monitor_group_cameras',
    'monitor_groups',
    'motion_masks',
    'notification_dispatches',
    'nvr_recording_downloads',
    'preview_telemetry_events',
    'recognition_logs',
    'registered_persons',
    'rule_executions',
    'test_mode_sessions',
    'timelapse_configs',
    'timelapse_videos',
    'zone_events'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = v_table
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
    END IF;
  END LOOP;
END $$;

COMMIT;

-- ROLLBACK:
-- BEGIN;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.zone_events;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.timelapse_videos;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.timelapse_configs;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.test_mode_sessions;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.rule_executions;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.registered_persons;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.recognition_logs;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.preview_telemetry_events;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.nvr_recording_downloads;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.notification_dispatches;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.motion_masks;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.monitor_groups;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.monitor_group_cameras;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.event_alerts;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.cameras;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.camera_schedules;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.camera_health_state;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.camera_events;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.analysis_history;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.alerts;
-- ALTER TABLE public.rule_executions REPLICA IDENTITY DEFAULT;
-- ALTER TABLE public.test_mode_sessions REPLICA IDENTITY DEFAULT;
-- ALTER TABLE public.zone_events REPLICA IDENTITY DEFAULT;
-- ALTER TABLE public.camera_events REPLICA IDENTITY DEFAULT;
-- ALTER TABLE public.cameras REPLICA IDENTITY DEFAULT;
-- ALTER TABLE public.alerts REPLICA IDENTITY DEFAULT;
-- COMMIT;