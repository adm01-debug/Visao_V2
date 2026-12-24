-- Fecha o EXECUTE para `authenticated` em duas rotinas internas que o
-- `npm run db:check:definer` ainda reprovava apos a migration
-- `20261210160000_revoga_execute_das_rotinas_internas.sql`.
--
-- Causa raiz: a mesma de `20261210160000` (GRANT EXECUTE amplo em
-- `20261208233000_grants_anon_fora_das_funcoes.sql`); estas duas nao foram
-- fechadas naquela rodada porque o cross-reference inicial so olhou nomes em
-- `src/` e `supabase/functions` por ocorrencia textual simples, e os dois
-- nomes aparecem em `src/integrations/supabase/types.ts` (tipos gerados) e em
-- comentarios (`src/lib/motionMaskRedaction.ts`,
-- `supabase/functions/process-frame/index.ts`) sem nenhuma chamada real.
--
-- Confirmado nesta rodada:
--   - `list_cron_jobs_service()`: so chamada via `.rpc()` em
--     `supabase/functions/cron-watchdog/index.ts`, que usa
--     `SUPABASE_SERVICE_ROLE_KEY` (service_role, nao authenticated).
--   - `point_triggers_motion(uuid,numeric,numeric)`: a logica real roda
--     server-side dentro de `process-frame` (edge function); o nome em
--     `src/` e so comentario/tipo gerado, nenhum `.rpc()` real.
--   - nenhuma das duas e chamada pelo corpo de outra funcao de `public`
--     (checado via `pg_proc.prosrc ilike '%<nome>%'`).
--
-- Acesso preservado: `service_role` e `postgres` continuam podendo executar
-- as duas. O app autenticado nao usa nenhuma das duas via RPC direta.
--
-- rollback:
--   grant execute on function public.list_cron_jobs_service() to authenticated;
--   grant execute on function public.point_triggers_motion(uuid,numeric,numeric) to authenticated;

BEGIN;

REVOKE EXECUTE ON FUNCTION public.list_cron_jobs_service() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.point_triggers_motion(uuid,numeric,numeric) FROM authenticated;

COMMIT;