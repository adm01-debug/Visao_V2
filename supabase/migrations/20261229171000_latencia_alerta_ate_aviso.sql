BEGIN;

-- E166 — medir a espera entre o alerta e o aviso entregue.
--
-- O operador precisa saber quanto tempo o aviso demorou a chegar DEPOIS que o
-- alerta existiu. `duracao_ms` mede o POST do webhook, nao a espera. A coluna
-- nova guarda o intervalo em segundos; NULL significa "nao medido" (alerta
-- desconhecido, data invalida ou entrega anterior a esta migration), e nao
-- zero, que fingiria entrega instantanea.

ALTER TABLE public.webhook_deliveries
  ADD COLUMN IF NOT EXISTS latencia_alerta_s INTEGER;

COMMENT ON COLUMN public.webhook_deliveries.latencia_alerta_s IS
  'E166: segundos entre alerts.created_at e a entrega. NULL = nao medido.';

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_latencia
  ON public.webhook_deliveries (created_at DESC)
  WHERE latencia_alerta_s IS NOT NULL;

COMMIT;

-- ROLLBACK:
--   DROP INDEX IF EXISTS public.idx_webhook_deliveries_latencia;
--   ALTER TABLE public.webhook_deliveries DROP COLUMN IF EXISTS latencia_alerta_s;
