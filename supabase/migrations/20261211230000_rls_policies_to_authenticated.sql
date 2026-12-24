-- Fecha o gate `npm run db:check:rls` para 4 tabelas cujas policies ainda
-- declaram `roles={public}` em vez de `TO authenticated`.
--
-- Causa raiz: policies criadas nas migrations originais de
-- `behavior_analyses`, `ppe_configs`, `ppe_zones` e `user_roles` (antes do
-- padrao atual do repo de sempre escopar `TO authenticated`) nunca
-- declararam role explicita, o que no Postgres significa `PUBLIC` (aplica-se
-- tambem a `anon`).
--
-- Risco real hoje: nenhum. `anon` nao possui nenhum GRANT de tabela nestas 4
-- tabelas (confirmado via information_schema.table_privileges) - o Postgres
-- exige GRANT de tabela E policy de RLS simultaneamente, entao a ausencia do
-- GRANT ja bloqueia `anon` independente da role da policy. Esta migration e
-- blindagem em profundidade: fecha a policy agora para que uma futura
-- `GRANT ... TO anon` (ex.: erro de copy/paste em outra migration) nao reabra
-- aceso anonimo instantaneo via estas policies de `user_id = auth.uid()` ou
-- `user_id IS NULL` (que, com `anon`, teria `auth.uid()` NULL - ainda assim
-- falso, mas nao deve depender so disso).
--
-- `ppe_configs`/`ppe_zones` tem a clausula extra `OR (user_id IS NULL)` para
-- configuracoes globais/padrao compartilhadas entre usuarios autenticados -
-- preservada aqui, so a role muda de PUBLIC para authenticated.
--
-- `user_roles` tinha duas policies de SELECT concorrentes: "Users can view
-- own roles" (PUBLIC, redundante) e "Users and admins can view roles"
-- (authenticated, mais completa - cobre admin tambem). A redundante e
-- removida aqui; a completa ja cobre o caso de "ver os proprios papeis".
--
-- rollback:
--   recriar cada policy abaixo com "to public" no lugar de "to authenticated"
--   (e recriar "Users can view own roles" em user_roles com
--   `for select to public using (auth.uid() = user_id)`).

BEGIN;

-- behavior_analyses ----------------------------------------------------
DROP POLICY IF EXISTS "Users can delete own behavior_analyses" ON public.behavior_analyses;
CREATE POLICY "Users can delete own behavior_analyses"
  ON public.behavior_analyses FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own behavior_analyses" ON public.behavior_analyses;
CREATE POLICY "Users can insert own behavior_analyses"
  ON public.behavior_analyses FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own behavior_analyses" ON public.behavior_analyses;
CREATE POLICY "Users can view own behavior_analyses"
  ON public.behavior_analyses FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- ppe_configs ------------------------------------------------------------
DROP POLICY IF EXISTS "Users can delete own ppe_configs" ON public.ppe_configs;
CREATE POLICY "Users can delete own ppe_configs"
  ON public.ppe_configs FOR DELETE TO authenticated
  USING ((auth.uid() = user_id) OR (user_id IS NULL));

DROP POLICY IF EXISTS "Users can insert own ppe_configs" ON public.ppe_configs;
CREATE POLICY "Users can insert own ppe_configs"
  ON public.ppe_configs FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id) OR (user_id IS NULL));

DROP POLICY IF EXISTS "Users can update own ppe_configs" ON public.ppe_configs;
CREATE POLICY "Users can update own ppe_configs"
  ON public.ppe_configs FOR UPDATE TO authenticated
  USING ((auth.uid() = user_id) OR (user_id IS NULL));

DROP POLICY IF EXISTS "Users can view own ppe_configs" ON public.ppe_configs;
CREATE POLICY "Users can view own ppe_configs"
  ON public.ppe_configs FOR SELECT TO authenticated
  USING ((auth.uid() = user_id) OR (user_id IS NULL));

-- ppe_zones ----------------------------------------------------------------
DROP POLICY IF EXISTS "Users can delete own ppe_zones" ON public.ppe_zones;
CREATE POLICY "Users can delete own ppe_zones"
  ON public.ppe_zones FOR DELETE TO authenticated
  USING ((auth.uid() = user_id) OR (user_id IS NULL));

DROP POLICY IF EXISTS "Users can insert own ppe_zones" ON public.ppe_zones;
CREATE POLICY "Users can insert own ppe_zones"
  ON public.ppe_zones FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id) OR (user_id IS NULL));

DROP POLICY IF EXISTS "Users can update own ppe_zones" ON public.ppe_zones;
CREATE POLICY "Users can update own ppe_zones"
  ON public.ppe_zones FOR UPDATE TO authenticated
  USING ((auth.uid() = user_id) OR (user_id IS NULL));

DROP POLICY IF EXISTS "Users can view own ppe_zones" ON public.ppe_zones;
CREATE POLICY "Users can view own ppe_zones"
  ON public.ppe_zones FOR SELECT TO authenticated
  USING ((auth.uid() = user_id) OR (user_id IS NULL));

-- user_roles -----------------------------------------------------------
-- Redundante: "Users and admins can view roles" (authenticated) ja cobre
-- "ver os proprios papeis" (user_id = auth.uid()) e tambem admins.
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;

COMMIT;