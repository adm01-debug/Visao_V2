\set ON_ERROR_STOP on
BEGIN;
DO $g$ BEGIN IF EXISTS (SELECT 1 FROM webhook_deliveries WHERE "latencia_alerta_s" IS NOT NULL) THEN RAISE EXCEPTION 'desfazer recusado: webhook_deliveries.latencia_alerta_s tem dado'; END IF; ALTER TABLE webhook_deliveries DROP COLUMN IF EXISTS "latencia_alerta_s"; END $g$;
DROP INDEX IF EXISTS public."idx_webhook_deliveries_latencia";
COMMIT;
