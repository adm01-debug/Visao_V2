-- N-188: historico de entregas de webhook.
--
-- docs/WEBHOOKS.md:152-169 documentava `webhookService.getLogs(webhookId)` e
-- `POST /webhooks/test`, mas nenhuma das duas existia: o laco de webhook em
-- send-alert-notification nao gravava nada, entao nao havia de onde ler. Esta
-- tabela e a fonte do `getLogs`; a edge `webhook-test` grava nela tambem.
--
-- ROLLBACK:
--   DROP TABLE IF EXISTS public.webhook_deliveries;

BEGIN;

-- lint-ignore: R9 fila/estado de entregador de webhook do sistema (sem dono)
CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  -- URL ja redigida (redactWebhookUrl): o segredo do webhook nunca e gravado.
  webhook_url TEXT NOT NULL,
  event TEXT NOT NULL,
  -- 'delivered' | 'rejected_by_target' | 'refused' | 'error'
  status TEXT NOT NULL,
  http_status INTEGER,
  motivo TEXT,
  assinado BOOLEAN NOT NULL DEFAULT false,
  -- referencia opcional ao alerta que originou a entrega
  alert_id UUID,
  trace_id TEXT,
  duracao_ms INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT webhook_deliveries_status_check
    CHECK (status IN ('delivered', 'rejected_by_target', 'refused', 'error'))
);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_created_at
  ON public.webhook_deliveries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_status
  ON public.webhook_deliveries (status, created_at DESC);

COMMENT ON TABLE public.webhook_deliveries IS
  'Historico de entregas de webhook (N-188). URL sempre redigida.';

COMMENT ON COLUMN public.webhook_deliveries.webhook_url IS
  'URL de destino com usuario, senha, token de path e query secreta removidos.';

-- Só admin lê. A escrita é feita pela service_role (edges), que ignora RLS.
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins leem entregas de webhook" ON public.webhook_deliveries;
CREATE POLICY "Admins leem entregas de webhook"
  ON public.webhook_deliveries
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

REVOKE ALL ON public.webhook_deliveries FROM anon;
GRANT SELECT ON public.webhook_deliveries TO authenticated;

COMMIT;
