-- N-051: Web Push de verdade (assinatura no navegador + envio pelo servidor).
--
-- Antes: `public/sw.js` tinha handler `push`, mas nada assinava. O "push" do
-- sistema era `new Notification(...)` no cliente, que so aparece com a aba
-- aberta — com o navegador fechado o alerta critico simplesmente nao chega.
--
-- Esta migration guarda a assinatura do navegador por dispositivo. O envio
-- (com VAPID) fica na edge `push-notify`. Sem as duas chaves VAPID na tabela
-- `app_secrets`, o front nao oferece a assinatura e a edge responde 501 sem
-- tocar em nada — nada regride para quem ainda nao configurou as chaves.

BEGIN;

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users (id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  criado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  falhas_consecutivas integer NOT NULL DEFAULT 0,
  ultimo_erro text,
  ultimo_sucesso_em timestamptz
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON public.push_subscriptions (user_id);

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "push_subscriptions: dono le" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions: dono le" ON public.push_subscriptions
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "push_subscriptions: dono insere" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions: dono insere" ON public.push_subscriptions
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "push_subscriptions: dono atualiza" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions: dono atualiza" ON public.push_subscriptions
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "push_subscriptions: dono remove" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions: dono remove" ON public.push_subscriptions
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

-- Assinaturas sao pessoais: nem anon nem service_role precisam varrer a tabela.
REVOKE ALL ON TABLE public.push_subscriptions FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.push_subscriptions TO authenticated;

-- Guarda os segredos VAPID junto dos demais segredos de servidor. A chave
-- publica fica no `app_secrets` para o front ler a assinatura; a privada so a
-- edge (service_role) le.
-- lint-ignore: R9 tabela anterior a R9: divida declarada em docs/estado/separacao-de-dados-e122.md
CREATE TABLE IF NOT EXISTS public.push_vapid_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  public_key text NOT NULL,
  subject text NOT NULL DEFAULT 'mailto:alertas@visao.app',
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.push_vapid_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "push_vapid_config: autenticado le a chave publica" ON public.push_vapid_config;
CREATE POLICY "push_vapid_config: autenticado le a chave publica" ON public.push_vapid_config
  FOR SELECT TO authenticated
  USING (true);

REVOKE ALL ON TABLE public.push_vapid_config FROM anon;
GRANT SELECT ON TABLE public.push_vapid_config TO authenticated;

COMMIT;

-- ROLLBACK:
-- DROP TABLE IF EXISTS public.push_subscriptions;
-- DROP TABLE IF EXISTS public.push_vapid_config;
-- (o front deixa de oferecer a assinatura sozinho: sem as tabelas a leitura de
--  `push_vapid_config` falha e o botao "Ativar notificacoes" fica oculto)
