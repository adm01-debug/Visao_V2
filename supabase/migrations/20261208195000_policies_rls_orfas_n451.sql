-- =============================================================================
-- N-451 - Policies de RLS que existem em producao e nunca foram versionadas
-- =============================================================================
-- Achado em 2026-12-08 comparando `pg_policies` de producao (pmzxbffnbenkmzpnbehb)
-- com as `CREATE POLICY` de todas as migrations. Das 38 policies de `public` sem
-- texto no repo:
--   * 19 sao policies de particoes de `plate_detections`/`recognition_logs`. As
--     mais novas (`_user_isolation`) nascem do laco versionado em
--     `20260726155453_...:47` e `20260726160312_...:133` (`CREATE POLICY %I ...
--     USING (auth.uid() = user_id)`); as 4 antigas (`m2026_05`, `m2026_06`,
--     `y2025_y2026_pre` e `_default`) foram criadas a mao com outro nome e o
--     MESMO predicado de dono. Nada a recuperar: o laco cobre as particoes novas;
--   * 12 sao duplicata declarada: `notification_configs` (5 policies ja no repo),
--     `ppe_configs` (1), `user_roles` (10) e `test_mode_suppressions` (1 de 2);
--   * as 7 restantes (5 tabelas) NAO tem nenhuma policy em nenhuma migration. Com
--     RLS ligada no banco e sem policy, um ambiente reconstruido negaria tudo:
--     a tela de historico das regras (`src/hooks/useRuleActionLog.ts:38`), os
--     snapshots de dry-run, as varreduras de auto-cura e as supressoes de
--     test-mode ficariam vazias.
--
-- As definicoes abaixo sao as de producao, copiadas de `pg_policies`.
--
-- ROLLBACK:
--   drop policy if exists "reconcile snapshots são inacessíveis por Data API" on public.admission_reconcile_snapshots;
--   drop policy if exists "Admins veem varreduras de auto-cura" on public.agent_healing_runs;
--   drop policy if exists "Servico gerencia varreduras de auto-cura" on public.agent_healing_runs;
--   drop policy if exists "Admins view all dry-run snapshots" on public.dry_run_report_snapshots;
--   drop policy if exists "Users manage own dry-run snapshots" on public.dry_run_report_snapshots;
--   drop policy if exists "Dono lê o histórico das próprias regras" on public.rule_action_log;
--   drop policy if exists "Users view own test-mode suppressions" on public.test_mode_suppressions;

BEGIN;

ALTER TABLE public.admission_reconcile_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_healing_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dry_run_report_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rule_action_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_mode_suppressions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.admission_reconcile_snapshots TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agent_healing_runs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dry_run_report_snapshots TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rule_action_log TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.test_mode_suppressions TO authenticated;

DROP POLICY IF EXISTS "reconcile snapshots são inacessíveis por Data API" ON public.admission_reconcile_snapshots;
CREATE POLICY "reconcile snapshots são inacessíveis por Data API"
  ON public.admission_reconcile_snapshots
  FOR ALL TO anon, authenticated
  USING (false) WITH CHECK (false);

DROP POLICY IF EXISTS "Admins veem varreduras de auto-cura" ON public.agent_healing_runs;
CREATE POLICY "Admins veem varreduras de auto-cura"
  ON public.agent_healing_runs
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Servico gerencia varreduras de auto-cura" ON public.agent_healing_runs;
CREATE POLICY "Servico gerencia varreduras de auto-cura"
  ON public.agent_healing_runs
  FOR ALL TO service_role
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admins view all dry-run snapshots" ON public.dry_run_report_snapshots;
CREATE POLICY "Admins view all dry-run snapshots"
  ON public.dry_run_report_snapshots
  FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Users manage own dry-run snapshots" ON public.dry_run_report_snapshots;
CREATE POLICY "Users manage own dry-run snapshots"
  ON public.dry_run_report_snapshots
  FOR ALL TO authenticated
  USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));

DROP POLICY IF EXISTS "Dono lê o histórico das próprias regras" ON public.rule_action_log;
CREATE POLICY "Dono lê o histórico das próprias regras"
  ON public.rule_action_log
  FOR SELECT TO authenticated
  USING ((user_id = ( SELECT auth.uid() AS uid)));

DROP POLICY IF EXISTS "Users view own test-mode suppressions" ON public.test_mode_suppressions;
CREATE POLICY "Users view own test-mode suppressions"
  ON public.test_mode_suppressions
  FOR SELECT TO authenticated
  USING (((auth.uid() = user_id) OR has_role(auth.uid(), 'admin'::app_role)));

COMMIT;
