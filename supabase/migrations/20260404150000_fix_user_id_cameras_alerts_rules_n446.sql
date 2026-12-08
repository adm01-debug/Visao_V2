-- =============================================================================
-- N-446 - `user_id` de cameras/alerts/rules nunca foi versionado
-- =============================================================================
-- Achado em 2026-12-08 comparando `information_schema.columns` de producao
-- (pmzxbffnbenkmzpnbehb) com o historico de migrations: das 2162 colunas de
-- `public`, so 3 nao existiam em nenhuma migracao - e sao justamente as colunas
-- de dono das tres tabelas centrais:
--
--   cameras.user_id  uuid NOT NULL DEFAULT auth.uid()  FK auth.users ON DELETE CASCADE
--   alerts.user_id   uuid NOT NULL DEFAULT auth.uid()  FK auth.users ON DELETE CASCADE
--   rules.user_id    uuid NOT NULL DEFAULT auth.uid()  FK auth.users ON DELETE CASCADE
--
-- Todas foram criadas pelo painel (SQL editor) antes de
-- `20260404155606_76d7a62e`, que e a primeira migracao a escrever policies
-- `USING (auth.uid() = user_id)` nessas tabelas. Consequencia: reaplicar o
-- historico num banco vazio quebrava nessa migracao com
-- `column "user_id" does not exist` e, com isso, nenhum ambiente novo subia com
-- a aplicacao multipla-tenant de cameras, alertas e regras.
--
-- Por isso esta migracao tem data ANTERIOR a 20260404155606: no replay
-- cronologico a coluna passa a existir antes das policies. Em producao ela
-- roda no fim e e no-op (as 3 colunas e as 3 FKs ja existem desde entao).
--
-- Idempotente: ADD COLUMN IF NOT EXISTS, FK condicionada a pg_constraint,
-- DEFAULT reaplicado, NOT NULL so quando a tabela nao tem nulo (num banco
-- reconstruido a tabela esta vazia, entao o NOT NULL entra como em producao).
--
-- Aplicada em producao? NAO - aguarda aprovacao do dono (regra 8; la e no-op).
--
-- ROLLBACK: `ALTER TABLE public.cameras DROP CONSTRAINT IF EXISTS cameras_user_id_fkey;` idem
-- alerts/rules e `ALTER TABLE public.<t> DROP COLUMN IF EXISTS user_id;` nas tres tabelas.
-- =============================================================================

BEGIN;

ALTER TABLE public.cameras ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.alerts  ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.rules   ADD COLUMN IF NOT EXISTS user_id uuid;

ALTER TABLE public.cameras ALTER COLUMN user_id SET DEFAULT auth.uid();
ALTER TABLE public.alerts  ALTER COLUMN user_id SET DEFAULT auth.uid();
ALTER TABLE public.rules   ALTER COLUMN user_id SET DEFAULT auth.uid();

DO $owner$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.cameras WHERE user_id IS NULL) THEN
    ALTER TABLE public.cameras ALTER COLUMN user_id SET NOT NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.alerts WHERE user_id IS NULL) THEN
    ALTER TABLE public.alerts ALTER COLUMN user_id SET NOT NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.rules WHERE user_id IS NULL) THEN
    ALTER TABLE public.rules ALTER COLUMN user_id SET NOT NULL;
  END IF;
END $owner$;

DO $fk$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cameras_user_id_fkey') THEN
    ALTER TABLE public.cameras ADD CONSTRAINT cameras_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'alerts_user_id_fkey') THEN
    ALTER TABLE public.alerts ADD CONSTRAINT alerts_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rules_user_id_fkey') THEN
    ALTER TABLE public.rules ADD CONSTRAINT rules_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $fk$;

COMMIT;
