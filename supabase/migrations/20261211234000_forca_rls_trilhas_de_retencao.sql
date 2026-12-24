-- As migrations que criaram estas tabelas (20260728222828, 20260729151504)
-- já tinham `ALTER TABLE ... FORCE ROW LEVEL SECURITY`, mas o estado de
-- produção mostrou relforcerowsecurity=false — o comando foi perdido em algum
-- replay posterior. Sem FORCE, o dono da tabela ignora as policies: qualquer
-- código que rode como `postgres` (migrations, RPC elevada, painel SQL) escreve
-- sem passar pela regra administrativa.
--
-- `maintenance_dispatch_suppressions` já está FORCE em produção desde
-- 20260729145038; fica fora para não gerar diff sem efeito.
--
-- Medido em produção (2026-12-11) com
-- `select relrowsecurity, relforcerowsecurity from pg_class`:
--   admission_ledger_purge_runs        t|f
--   admission_reconcile_purge_runs     t|f
--   maintenance_suppression_purge_runs t|f
--
-- ROLLBACK: ALTER TABLE <tabela> NO FORCE ROW LEVEL SECURITY;

BEGIN;

ALTER TABLE public.admission_ledger_purge_runs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.admission_reconcile_purge_runs FORCE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_suppression_purge_runs FORCE ROW LEVEL SECURITY;

COMMIT;

-- rollback:
-- ALTER TABLE public.admission_ledger_purge_runs NO FORCE ROW LEVEL SECURITY;
-- ALTER TABLE public.admission_reconcile_purge_runs NO FORCE ROW LEVEL SECURITY;
-- ALTER TABLE public.maintenance_suppression_purge_runs NO FORCE ROW LEVEL SECURITY;