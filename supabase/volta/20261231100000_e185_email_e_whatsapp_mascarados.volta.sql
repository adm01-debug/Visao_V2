-- ==================================================================
-- DESFAZER de 20261231100000_e185_email_e_whatsapp_mascarados.sql
-- ==================================================================
-- Devolve o banco ao estado anterior: a tabela notification_recipients
-- volta a poder ser lida por authenticated (policy do dono), a visao
-- mascarada e as duas funcoes de mascara somem.
--
-- ATENCAO: depois de rodar isto, a tela IncidentNotificationsPage precisa
-- voltar a ler a tabela e a mostrar email/whatsapp_phone. Sem isso ela
-- nao mostra mais o contato (a visao nao existe mais).
--
-- Nenhuma linha de dado e apagada: a tabela base nunca foi tocada por
-- esta migration.
-- ==================================================================

BEGIN;

-- 1) A visao deixa de existir.
DROP VIEW IF EXISTS public.notification_recipients_seguro;

-- 2) A leitura direta volta, com a policy original do dono da linha.
DROP POLICY IF EXISTS recipients_own_select ON public.notification_recipients;
CREATE POLICY recipients_own_select ON public.notification_recipients
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

GRANT SELECT ON public.notification_recipients TO authenticated;

-- 3) As funcoes de mascara somem (ninguem mais as usa).
DROP FUNCTION IF EXISTS public.mascarar_email(text);
DROP FUNCTION IF EXISTS public.mascarar_telefone(text);

COMMIT;