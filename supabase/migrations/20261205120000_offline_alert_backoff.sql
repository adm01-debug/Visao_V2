BEGIN;

-- Backoff de reaviso de camera offline.
--
-- camera-health-monitor roda a cada 3 min e renotificava a mesma camera
-- offline a cada 30 min, para sempre: 48 alertas/dia por camera cronica. Em
-- producao isso gerou 79.280 linhas em public.alerts, ~6.700 para cada uma das
-- cameras que nunca responderam.
--
-- offline_alert_count guarda quantos avisos de offline ja foram emitidos desde
-- a ultima recuperacao; a edge dobra o intervalo a cada aviso.
ALTER TABLE public.camera_health_state
  ADD COLUMN IF NOT EXISTS offline_alert_count INTEGER NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.camera_health_state.offline_alert_count IS
  'Avisos de offline emitidos desde a ultima recuperacao; usado como expoente do backoff de camera-health-monitor.';

COMMIT;

-- ROLLBACK:
-- ALTER TABLE public.camera_health_state DROP COLUMN IF EXISTS offline_alert_count;