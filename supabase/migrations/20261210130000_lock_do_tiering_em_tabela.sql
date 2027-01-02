-- Da ao `storage-tiering-orchestrator` uma exclusao mutua que funciona via PostgREST.
--
-- A edge chama `rpc('pg_try_advisory_lock', { key })` e
-- `rpc('pg_advisory_unlock', { key })`, mas nenhuma das duas existia em
-- `public`: o rpc devolvia erro, o codigo caia no fallback `return true` e toda
-- execucao seguia SEM trava. Medido no banco de producao (2026-12-10): 3.754
-- execucoes de `storage-tiering-runs`/`storage_tiering_runs`, `skipped_lock` = 0.
-- Como o job roda a cada 15 min e um lote grande pode passar disso, duas
-- execucoes sobrepostas promovem o mesmo objeto duas vezes.
--
-- Advisory lock de sessao NAO serve aqui: PostgREST usa pool de conexoes e o
-- `unlock` quase sempre cai em outra conexao, deixando o lock preso ate a
-- sessao morrer. A trava abaixo e uma linha em tabela, com TTL: atomica, sem
-- acoplamento a sessao e com expiracao automatica se o processo morrer sem
-- liberar. As duas funcoes mantem o nome que a edge ja chama, entao nao precisa
-- redeploy da function.

BEGIN;

-- lint-ignore: R9 tabela interna: so service_role escreve e le, sem dono
CREATE TABLE IF NOT EXISTS public.service_locks (
  key bigint PRIMARY KEY,
  acquired_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  runner text
);

COMMENT ON TABLE public.service_locks IS
  'Trava entre execucoes concorrentes de rotinas internas (TTL). Servico apenas: '
  'sem grant para anon/authenticated.';

ALTER TABLE public.service_locks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.service_locks FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_locks TO service_role;

-- TTL padrao de 10 min: quatro vezes o intervalo do job e cinco vezes o
-- `TIER_TIMEOUT_MS` de cada tier (120 s), para nao expirar no meio do trabalho.
CREATE OR REPLACE FUNCTION public.pg_try_advisory_lock(key bigint, ttl_seconds integer DEFAULT 600)
RETURNS boolean
LANGUAGE sql
VOLATILE
SECURITY INVOKER
SET search_path = public, pg_catalog
AS $function$
  WITH up AS (
    INSERT INTO public.service_locks AS l (key, acquired_at, expires_at)
    VALUES ($1, now(), now() + make_interval(secs => greatest($2, 30)))
    ON CONFLICT (key) DO UPDATE
      SET acquired_at = excluded.acquired_at,
          expires_at  = excluded.expires_at
      WHERE l.expires_at <= now()
    RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM up)
$function$;

COMMENT ON FUNCTION public.pg_try_advisory_lock(bigint, integer) IS
  'Trava com TTL para rotinas internas. Nome mantido por compatibilidade com '
  'rpc("pg_try_advisory_lock", { key }) em supabase/functions/storage-tiering-orchestrator.';

CREATE OR REPLACE FUNCTION public.pg_advisory_unlock(key bigint)
RETURNS boolean
LANGUAGE sql
VOLATILE
SECURITY INVOKER
SET search_path = public, pg_catalog
AS $function$
  WITH del AS (
    DELETE FROM public.service_locks WHERE service_locks.key = $1 RETURNING 1
  )
  SELECT EXISTS (SELECT 1 FROM del)
$function$;

REVOKE ALL ON FUNCTION public.pg_try_advisory_lock(bigint, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pg_advisory_unlock(bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pg_try_advisory_lock(bigint, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.pg_advisory_unlock(bigint) TO service_role;

COMMIT;

-- ROLLBACK: drop function public.pg_try_advisory_lock(bigint, integer);
-- drop function public.pg_advisory_unlock(bigint); drop table public.service_locks;
