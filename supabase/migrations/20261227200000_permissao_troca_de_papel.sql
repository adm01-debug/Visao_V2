-- replace_user_role e chamada so pela edge admin-users, com service_role.
-- Alinha a permissao com a das outras funcoes internas.

BEGIN;

REVOKE ALL ON FUNCTION public.replace_user_role(uuid, public.app_role, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_user_role(uuid, public.app_role, uuid) TO service_role;

COMMIT;

-- ROLLBACK:
--   BEGIN;
--   GRANT EXECUTE ON FUNCTION public.replace_user_role(uuid, public.app_role, uuid) TO authenticated;
--   COMMIT;
