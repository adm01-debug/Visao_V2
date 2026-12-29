-- N-187: fila de retry de webhook (5 tentativas: 1m / 5m / 15m / 1h).
--
-- docs/WEBHOOKS.md:81-96 especifica as tentativas, mas o envio em
-- send-alert-notification so tinha uma: a falha era descartada e o cliente
-- ficava sem saber que o alerta nunca chegou no destino. A edge
-- `webhook-retry` drena esta fila a cada minuto.
--
-- A URL fica em texto integral porque o reenvio precisa do segredo do path.
-- Somente a service_role acessa (RLS ligada, sem policy para authenticated);
-- o historico legivel continua em `webhook_deliveries`, com a URL redigida.
--
-- ROLLBACK:
--   DROP TABLE IF EXISTS public.webhook_retry_queue;

BEGIN;

-- lint-ignore: R9 fila/estado de entregador de webhook do sistema (sem dono)
CREATE TABLE IF NOT EXISTS public.webhook_retry_queue (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  webhook_url TEXT NOT NULL,
  event TEXT NOT NULL,
  -- corpo exato da primeira tentativa: a assinatura HMAC cobre esses bytes
  payload TEXT NOT NULL,
  assinatura TEXT,
  alert_id UUID,
  trace_id TEXT,
  -- 1 = primeira retentativa, ate 4
  tentativa INTEGER NOT NULL DEFAULT 1,
  proxima_tentativa_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultimo_status INTEGER,
  ultimo_erro TEXT,
  -- 'pendente' | 'entregue' | 'esgotado' | 'cancelado'
  estado TEXT NOT NULL DEFAULT 'pendente',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT webhook_retry_queue_tentativa_check CHECK (tentativa BETWEEN 1 AND 4),
  CONSTRAINT webhook_retry_queue_estado_check
    CHECK (estado IN ('pendente', 'entregue', 'esgotado', 'cancelado'))
);

-- O drain consulta sempre estado + vencimento.
CREATE INDEX IF NOT EXISTS idx_webhook_retry_queue_pendentes
  ON public.webhook_retry_queue (proxima_tentativa_em)
  WHERE estado = 'pendente';

CREATE INDEX IF NOT EXISTS idx_webhook_retry_queue_alert
  ON public.webhook_retry_queue (alert_id)
  WHERE alert_id IS NOT NULL;

COMMENT ON TABLE public.webhook_retry_queue IS
  'Fila de retry de webhook (N-187). URL integral: so a service_role acessa.';

-- Tabela funcional interna da edge: nenhuma policy para authenticated.
ALTER TABLE public.webhook_retry_queue ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.webhook_retry_queue FROM anon, authenticated;
-- A drenagem e feita pela service_role (edge `webhook-retry`), que precisa de
-- acesso explicito para reenviar e atualizar o estado da linha.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.webhook_retry_queue TO service_role;

COMMIT;
