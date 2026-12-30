BEGIN;

-- DESFAZER de 20261231100000_e185_email_e_whatsapp_mascarados.sql (PR #969).
--
-- A migration tirou a leitura direta de notification_recipients para authenticated
-- e passou o contato por uma visao mascarada. Este arquivo devolve exatamente o
-- estado medido em producao antes dela:
--   policy recipients_own_select           = existia
--   GRANT SELECT para authenticated        = existia
--   visao notification_recipients_seguro   = nao existia
--   mascarar_email / mascarar_telefone     = nao existiam
--
-- Ordem: some a visao mascarada antes das funcoes que ela usa; o acesso direto
-- volta antes, para a tela nao ficar sem nenhuma fonte de leitura.

-- 1. A visao mascarada deixa de existir.
DROP VIEW IF EXISTS public.notification_recipients_seguro;

-- 2. Volta a leitura direta pelo dono da linha.
GRANT SELECT ON public.notification_recipients TO authenticated;

DROP POLICY IF EXISTS recipients_own_select ON public.notification_recipients;
CREATE POLICY recipients_own_select ON public.notification_recipients
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- 3. As duas funcoes de mascara do visitante deixam de existir.
DROP FUNCTION IF EXISTS public.mascarar_email(text);
DROP FUNCTION IF EXISTS public.mascarar_telefone(text);

COMMIT;
