-- =============================================================================
-- N-445 - Indices e policy de producao sem declaracao nas migrations
-- =============================================================================
-- Achado em 2026-12-08 comparando `pg_indexes`/`pg_policies` de producao com o
-- historico do repo (particoes e indices de constraint foram descartados: nascem
-- da tabela-mae, nao precisam de declaracao).
--
-- Indices: 491 em producao, 8 reais sem `CREATE INDEX` no repo (definicoes
-- copiadas de `pg_indexes` - incluindo o indice parcial de
-- `maintenance_alert_dispatches`). Sem eles, consultas de fila de dispatch,
-- auditoria de erro por usuario, grupos de PTZ lock, healing de agente e eventos
-- de zona varrem a tabela inteira.
--
-- Policy: `collab_network_secrets` tem todas as policies de dono/membro no repo,
-- menos `collab_network_secrets_admin_select` (admin lendo os segredos da rede
-- colaborativa). Num ambiente reconstruido o admin perderia o acesso que hoje tem
-- em producao.
--
-- Nao versionado de proposito (duplicata em producao, sem ganho): as 4 policies
-- "Users can * own ppe_configs" e os triggers `set_ppe_configs_updated_at` /
-- `set_ppe_zones_updated_at` duplicam `Users can manage own ppe_configs` e
-- `update_ppe_*_updated_at` de 20251220_ppe_heatmap_tables.sql;
-- "Users can view own roles" e "Users can manage their notification configs"
-- duplicam as policies ja declaradas em `user_roles` e `notification_configs`.
--
-- Aplicada em producao? NAO - aguarda aprovacao do dono (regra 8); la e no-op
-- (indices e policy ja existem).
--
-- ROLLBACK: `DROP INDEX IF EXISTS public.<indice>` para os 8 indices e
-- `DROP POLICY IF EXISTS "collab_network_secrets_admin_select" ON public.collab_network_secrets`.
-- =============================================================================

BEGIN;

CREATE INDEX IF NOT EXISTS idx_edge_error_audit_user_created ON public.edge_function_error_audit USING btree (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mae_routine_severity_created ON public.maintenance_alert_events USING btree (routine, severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_camera_ptz_locks_camera_user ON public.camera_ptz_locks USING btree (camera_id, user_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_dispatches_status ON public.maintenance_alert_dispatches USING btree (status, created_at DESC) WHERE (status = ANY (ARRAY['pending'::text, 'failed'::text]));
CREATE INDEX IF NOT EXISTS idx_rtsp_reval_user_camera ON public.rtsp_revalidation_schedules USING btree (user_id, camera_id);
CREATE INDEX IF NOT EXISTS idx_agent_healing_actions_agent_created ON public.agent_healing_actions USING btree (agent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_site_plan_placements_user_plan ON public.site_plan_placements USING btree (user_id, plan_id);
CREATE INDEX IF NOT EXISTS idx_zone_events_timestamp ON public.zone_events USING btree ("timestamp" DESC);

DROP POLICY IF EXISTS "collab_network_secrets_admin_select" ON public.collab_network_secrets;
CREATE POLICY "collab_network_secrets_admin_select" ON public.collab_network_secrets
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));

COMMIT;
