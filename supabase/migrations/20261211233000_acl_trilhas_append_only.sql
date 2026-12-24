-- Fecha a mutação direta das trilhas append-only que nasceram com o grant
-- padrão da plataforma (authenticated = INSERT,SELECT,UPDATE,DELETE em toda
-- tabela nova de public). O append-only já era garantido pelo trigger
-- `block_admission_ledger_mutation` e pela ausência de policy de UPDATE/DELETE,
-- mas o ACL concedia mutação: qualquer regressão de RLS abriria escrita.
--
-- Medido em produção (2026-12-11): os seis gates de trilha
-- (admission-ledger, admission-retention, reconcile-retention,
-- suppression-retention) falhavam exatamente por este ACL herdado.
--
-- Consumidores conferidos antes do revoke:
--   admission_ledger_windows        -> front grava via Data API (INSERT+SELECT),
--                                      nunca UPDATE/DELETE (src/hooks/useAdmissionLedger*)
--   admission_ledger_purge_runs     -> SELECT em useAdmissionPurgeHistory.ts:36; escrita é do cron purge_admission_ledger
--   admission_reconcile_purge_runs  -> trilha escrita por purge_admission_reconcile_snapshots
--   maintenance_suppression_purge_runs -> trilha escrita por purge_dispatch_suppressions
--   maintenance_dispatch_suppressions  -> só a edge maintenance-alerts-dispatch (service_role) escreve; leitura via RPC

BEGIN;

REVOKE UPDATE, DELETE, TRUNCATE ON public.admission_ledger_windows FROM anon, authenticated;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.admission_ledger_purge_runs FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.admission_reconcile_purge_runs FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.maintenance_suppression_purge_runs FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.maintenance_dispatch_suppressions FROM anon, authenticated;

COMMIT;

-- rollback:
-- GRANT INSERT, UPDATE, DELETE ON public.admission_ledger_windows TO authenticated;
-- GRANT INSERT, UPDATE, DELETE ON public.admission_ledger_purge_runs TO authenticated;
-- GRANT INSERT, UPDATE, DELETE ON public.admission_reconcile_purge_runs TO authenticated;
-- GRANT INSERT, UPDATE, DELETE ON public.maintenance_suppression_purge_runs TO authenticated;
-- GRANT INSERT, UPDATE, DELETE ON public.maintenance_dispatch_suppressions TO authenticated;