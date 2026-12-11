-- Fecha as duas rotinas internas que ficaram com EXECUTE para `authenticated`.
--
-- Origem: `20261208233000_grants_anon_fora_das_funcoes.sql` (linha 53) faz
--   GRANT EXECUTE ON FUNCTION <cada funcao de public> TO authenticated, service_role
-- para garantir que nada da UI perdesse chamada. Efeito colateral: duas rotinas
-- que o gate `tests/rls/dba-privileges.sql` trata como internas voltaram a ficar
-- expostas a qualquer sessao logada:
--   * close_expired_test_sessions()  -> so o cron chama;
-- (as rotinas abaixo sao as que o gate db:check:dba/db:check:healing-arbiter
--  apontam em producao)
--   * system_health()                -> so a edge `health`, que usa service_role
--                                       (supabase/functions/health/index.ts:44-54);
--   * arbitrate_agent_healing(...)   -> so heal_local_agents() e o cron. A
--                                       migration de origem
--                                       (20260726223435_580842df...:38-40) revoga
--                                       de PUBLIC/anon e granta apenas a
--                                       service_role. Medido em 10/12/2026: as
--                                       duas sobrecargas com authenticated=t.
--                                       O gate db:check:healing-arbiter reprova
--                                       por isso ('executavel por
--                                       anon/authenticated').
-- Nenhuma tela do app chama essas RPCs (`grep` em src/ e supabase/functions
-- encontra apenas a edge com service_role e os tipos gerados).
--
-- Medido em 2026-12-10 em pmzxbffnbenkmzpnbehb:
--   close_expired_test_sessions -> anon=f, authenticated=t
--   system_health               -> anon=f, authenticated=t
--   arbitrate_agent_healing(text,text,text,integer,boolean) -> authenticated=t
--   arbitrate_agent_healing(text,text,text,bigint,boolean)  -> authenticated=t
-- e o gate `npm run db:check:dba` reprovava exatamente essas duas linhas.
--
-- rollback:
--   grant execute on function public.close_expired_test_sessions() to authenticated;
--   grant execute on function public.system_health() to authenticated;
--   grant execute on function public.arbitrate_agent_healing(text, text, text, integer, boolean) to authenticated;
--   grant execute on function public.arbitrate_agent_healing(text, text, text, bigint, boolean) to authenticated;

BEGIN;

REVOKE EXECUTE ON FUNCTION public.close_expired_test_sessions() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.system_health() FROM anon, authenticated, PUBLIC;

GRANT EXECUTE ON FUNCTION public.close_expired_test_sessions() TO service_role;
GRANT EXECUTE ON FUNCTION public.system_health() TO service_role;

REVOKE EXECUTE ON FUNCTION public.arbitrate_agent_healing(text, text, text, integer, boolean) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.arbitrate_agent_healing(text, text, text, bigint, boolean) FROM anon, authenticated, PUBLIC;

GRANT EXECUTE ON FUNCTION public.arbitrate_agent_healing(text, text, text, integer, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.arbitrate_agent_healing(text, text, text, bigint, boolean) TO service_role;

COMMIT;
