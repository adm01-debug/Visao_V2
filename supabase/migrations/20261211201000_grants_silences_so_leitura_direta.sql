-- Fecha a escrita direta em `collab_notification_silences` por `authenticated`.
--
-- A tabela tem apenas a policy de SELECT (`collab_silences_select_own`), entao
-- INSERT/UPDATE/DELETE concedidos no GRANT nunca funcionaram: a RLS barrava
-- antes. O efeito pratico era ruido de superficie (o gate `db:check:collab-silence`
-- reprova a combinacao) e a impressao de que o cliente altera a tabela.
--
-- Escrita passa por DEFINER: `collab_set_notification_silence(uuid, text[], timestamptz)`
-- e `collab_clear_notification_silence(uuid)`, ambas SECURITY DEFINER, mais
-- `collab_purge_notifications` (cron) e `delete_user_data` (LGPD). O front
-- (src/hooks/useCollabSilence.ts) so faz SELECT direto.

BEGIN;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.collab_notification_silences FROM authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE public.collab_notification_silences FROM anon;

COMMIT;

-- rollback:
--   GRANT INSERT, UPDATE, DELETE ON TABLE public.collab_notification_silences TO authenticated;
