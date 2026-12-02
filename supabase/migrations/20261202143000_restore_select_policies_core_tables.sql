-- Restaura a política de SELECT das 10 tabelas centrais do produto.
--
-- Causa raiz (medida em produção pmzxbffnbenkmzpnbehb em 2026-12-02):
-- as 10 tabelas abaixo têm RLS ativo e políticas de INSERT/UPDATE/DELETE com
-- `auth.uid() = user_id`, mas NENHUMA política de SELECT. Com RLS ativo e sem
-- política de SELECT o Postgres nega toda leitura: um usuário autenticado dono
-- de 26.389 câmeras enxergava 0 linhas.
--
--   select count(*) filter (where cmd='SELECT') from pg_policies
--     where tablename='cameras';  -- 0
--
-- Efeitos colaterais que isso explicava:
--  1. Toda a UI de câmeras/alertas/zonas/pessoas/placas vinha vazia em produção.
--  2. O guarda do seed de mock (`select('id').limit(1)`) nunca via linha nenhuma,
--     então reinseria os 8 mocks a cada montagem: 79.168 câmeras e 21.968 alertas
--     falsos acumulados entre 2026-07-16 e 2026-12-02.
--
-- As políticas abaixo são as mesmas que `20260404155606_*.sql` e
-- `20251220111343_*.sql` já declaram no repo e que a migração de 2026-07-31 não
-- levou para o projeto novo. Expressão em `(select auth.uid())` para o planner
-- avaliar uma vez por query (initPlan) em vez de por linha.

-- cameras

-- ROLLBACK:
--   BEGIN;
--   DROP POLICY IF EXISTS "Users can view their own cameras" ON public.cameras;
--   DROP POLICY IF EXISTS "Users can view their own alerts" ON public.alerts;
--   DROP POLICY IF EXISTS "Users can view their own zones" ON public.zones;
--   DROP POLICY IF EXISTS "Users can view their own zone events" ON public.zone_events;
--   DROP POLICY IF EXISTS "Users can view their own persons" ON public.registered_persons;
--   DROP POLICY IF EXISTS "Users can view their own plates" ON public.registered_plates;
--   DROP POLICY IF EXISTS "Users can view their own plate detections" ON public.plate_detections;
--   DROP POLICY IF EXISTS "Users can view their own recognition logs" ON public.recognition_logs;
--   DROP POLICY IF EXISTS "Users can view their own analysis" ON public.analysis_history;
--   DROP POLICY IF EXISTS "Users can view their own panic_events" ON public.panic_events;
--   DROP POLICY IF EXISTS "Admins and managers can view panic events" ON public.panic_events;
--   COMMIT;
--   Reverter devolve o sistema ao estado em que nenhum usuario autenticado le
--   camera, alerta, zona, pessoa ou placa alguma. Nao e um rollback seguro de
--   produto: so use se a liberacao de leitura tiver causado vazamento entre
--   contas, e nesse caso corrija a expressao da policy em vez de remove-la.

BEGIN;

DROP POLICY IF EXISTS "Users can view their own cameras" ON public.cameras;
CREATE POLICY "Users can view their own cameras"
  ON public.cameras FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- alerts
DROP POLICY IF EXISTS "Users can view their own alerts" ON public.alerts;
CREATE POLICY "Users can view their own alerts"
  ON public.alerts FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- zones
DROP POLICY IF EXISTS "Users can view their own zones" ON public.zones;
CREATE POLICY "Users can view their own zones"
  ON public.zones FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- zone_events
DROP POLICY IF EXISTS "Users can view their own zone events" ON public.zone_events;
CREATE POLICY "Users can view their own zone events"
  ON public.zone_events FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- registered_persons
DROP POLICY IF EXISTS "Users can view their own persons" ON public.registered_persons;
CREATE POLICY "Users can view their own persons"
  ON public.registered_persons FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- registered_plates
DROP POLICY IF EXISTS "Users can view their own plates" ON public.registered_plates;
CREATE POLICY "Users can view their own plates"
  ON public.registered_plates FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- plate_detections
DROP POLICY IF EXISTS "Users can view their own plate detections" ON public.plate_detections;
CREATE POLICY "Users can view their own plate detections"
  ON public.plate_detections FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- recognition_logs
DROP POLICY IF EXISTS "Users can view their own recognition logs" ON public.recognition_logs;
CREATE POLICY "Users can view their own recognition logs"
  ON public.recognition_logs FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- analysis_history
DROP POLICY IF EXISTS "Users can view their own analysis" ON public.analysis_history;
CREATE POLICY "Users can view their own analysis"
  ON public.analysis_history FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

-- panic_events: o dono lê o próprio; admin e manager leem todos, para espelhar a
-- política de UPDATE "Admins and managers can update panic events" que já existe.
DROP POLICY IF EXISTS "Users can view their own panic_events" ON public.panic_events;
CREATE POLICY "Users can view their own panic_events"
  ON public.panic_events FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Admins and managers can view panic events" ON public.panic_events;
CREATE POLICY "Admins and managers can view panic events"
  ON public.panic_events FOR SELECT TO authenticated
  USING (
    public.has_role((select auth.uid()), 'admin'::app_role)
    OR public.has_role((select auth.uid()), 'manager'::app_role)
  );

-- GRANT: o papel `authenticated` já tem SELECT nestas tabelas por padrão do
-- Supabase; reafirmado aqui porque o lint de migrations cobra GRANT explícito.
GRANT SELECT ON public.cameras TO authenticated;
GRANT SELECT ON public.alerts TO authenticated;
GRANT SELECT ON public.zones TO authenticated;
GRANT SELECT ON public.zone_events TO authenticated;
GRANT SELECT ON public.registered_persons TO authenticated;
GRANT SELECT ON public.registered_plates TO authenticated;
GRANT SELECT ON public.plate_detections TO authenticated;
GRANT SELECT ON public.recognition_logs TO authenticated;
GRANT SELECT ON public.analysis_history TO authenticated;
GRANT SELECT ON public.panic_events TO authenticated;

COMMIT;
