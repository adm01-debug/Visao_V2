-- Higiene de permissao: `anon` nao executa funcao do app.
--
-- Estado medido em 2026-12-08 no banco de producao: 407 funcoes em `public`
-- tinham EXECUTE para `anon`. Nenhuma delas e chamada antes do login -- o app
-- inteiro roda com sessao (`src/pages/LoginPage.tsx`, `RegisterPage.tsx`,
-- `ResetPasswordPage.tsx`, `AuthCallback.tsx` e `src/components/auth/` nao tem
-- chamada `.rpc(`), e toda edge function usa `service_role`. O privilegio vinha
-- do default do Postgres (`EXECUTE ... TO PUBLIC`), herdado por `anon`.
--
-- Funcoes afetadas de maior risco entre as 365 do app: `get_camera_stream_url_v2`
-- (devolve a URL de stream da camera; a edge `resolve-camera-url` a chama com
-- `service_role`), `find_glacier_stuck_pending_alert` (objeto e `user_id` de
-- arquivos no Glacier; edge `glacier-stuck-monitor`), `list_cron_jobs_service`
-- (agenda interna; edge `cron-watchdog`) e `system_health` (edge `health`).
--
-- As 42 funcoes restantes com `anon` sao das extensoes `pg_trgm` e
-- `fuzzystrmatch`, de propriedade de `supabase_admin`; ficam intocadas.
--
-- Efeito medido antes: `anon` 407, `authenticated` 369, `service_role` 407.
-- Efeito medido depois, no banco de producao em 2026-12-08: `anon` 42 (so as
-- funcoes das extensoes, de `supabase_admin`), `authenticated` 369 e
-- `service_role` 407 -- nenhuma funcao do app perdida para quem precisa dela.
-- A migration e idempotente: reaplicar nao muda mais nada.
--
-- ROLLBACK:
--   -- Devolve a `anon` (via PUBLIC) o privilegio de executar as funcoes de
--   -- `public`, que era o estado antes desta migration.
--   BEGIN;
--   GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO PUBLIC; -- lint-ignore: R5 reversao ao estado anterior, nao uso novo
--   COMMIT;

BEGIN;

DO $$
DECLARE f record; tem_publico boolean;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig,
           coalesce(p.proacl, acldefault('f', p.proowner)) AS acl
      FROM pg_proc p
      JOIN pg_namespace n ON n.oid = p.pronamespace
     WHERE n.nspname = 'public'
       AND p.prokind = 'f'
       AND pg_get_userbyid(p.proowner) <> 'supabase_admin'
  LOOP
    tem_publico := EXISTS (
      SELECT 1 FROM aclexplode(f.acl) a
       WHERE a.grantee = 0 AND a.privilege_type = 'EXECUTE'
    );
    IF tem_publico THEN
      -- `anon` herda de PUBLIC: revogar so de `anon` nao bastaria.
      EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f.sig);
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f.sig);
    END IF;
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon', f.sig);
  END LOOP;
END $$;

-- Falha fechada: se sobrou funcao do app executavel por `anon`, a migration
-- inteira volta atras em vez de deixar a brecha pela metade.
DO $$
DECLARE sobrou bigint;
BEGIN
  SELECT count(*) INTO sobrou
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
   WHERE n.nspname = 'public'
     AND p.prokind = 'f'
     AND pg_get_userbyid(p.proowner) <> 'supabase_admin'
     AND has_function_privilege('anon', p.oid, 'EXECUTE');
  IF sobrou > 0 THEN
    RAISE EXCEPTION 'ainda ha % funcao(oes) do app executavel(is) por anon', sobrou;
  END IF;
END $$;

COMMIT;
