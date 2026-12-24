-- =============================================================================
-- Metas de produtividade por titular (painel "Metas e Alertas")
-- =============================================================================
-- `src/pages/goals-alerts/GoalsSettingsPanel.tsx` deixa o gestor ligar/desligar
-- meta e digitar alvo, mas nada era gravado: `goals` era
-- `useState(DEFAULT_GOALS)` em `GoalsAlertsPage.tsx` e nao havia nenhum
-- `supabase`/`mutate` no diretorio. Medido no projeto oficial
-- (`pmzxbffnbenkmzpnbehb`, 2026-12-18): nenhuma tabela `kpi_goal*` nem
-- `productivity_goal*` em `pg_tables`. Trocar de pagina ou recarregar devolvia
-- tudo ao padrao — a configuracao nunca existiu.
--
-- Modelo: o CATALOGO de metricas continua no codigo (`DEFAULT_GOALS` define
-- nome, unidade e direcao de cada uma, que sao propriedades da metrica, nao
-- escolha do usuario). A tabela guarda so o que o titular pode mudar: alvo,
-- limiar de alerta e se a meta vale. Uma linha por (titular, metrica).
--
-- `metric` NAO tem CHECK com a lista fechada de proposito: a tela monta o
-- resultado casando estas linhas sobre `DEFAULT_GOALS` por `metric`, entao
-- linha de metrica desconhecida e simplesmente ignorada pela UI. Com a lista
-- no CHECK, acrescentar metrica no codigo exigiria migration so para isso.
-- O formato (snake_case curto) fica barrado, para nao virar depositario de
-- texto livre.
--
-- ROLLBACK: DROP TABLE public.kpi_goals;

BEGIN;

CREATE TABLE IF NOT EXISTS public.kpi_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metric text NOT NULL,
  target numeric NOT NULL,
  alert_threshold numeric NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT kpi_goals_metric_formato CHECK (metric ~ '^[a-z][a-z0-9_]{1,39}$'),
  CONSTRAINT kpi_goals_target_nao_negativo CHECK (target >= 0),
  CONSTRAINT kpi_goals_threshold_percentual CHECK (alert_threshold >= 0 AND alert_threshold <= 100),
  CONSTRAINT kpi_goals_uma_linha_por_metrica UNIQUE (user_id, metric)
);

CREATE INDEX IF NOT EXISTS kpi_goals_user_idx ON public.kpi_goals (user_id);

COMMENT ON TABLE public.kpi_goals IS
  'Metas de produtividade por titular. Catalogo de metricas fica no codigo (DEFAULT_GOALS); aqui so alvo, limiar e se vale.';
COMMENT ON COLUMN public.kpi_goals.metric IS
  'Chave da metrica em DEFAULT_GOALS (ex.: productive_hours). Linha de metrica desconhecida e ignorada pela UI.';
COMMENT ON COLUMN public.kpi_goals.alert_threshold IS
  'Desvio percentual tolerado antes de a meta virar alerta (0 a 100).';

-- O projeto tem ALTER DEFAULT PRIVILEGES concedendo arwd a `authenticated` em
-- toda tabela nova de `public`, entao o REVOKE vem antes para o GRANT abaixo
-- ser a palavra final.
REVOKE ALL ON public.kpi_goals FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kpi_goals TO authenticated;
GRANT ALL ON public.kpi_goals TO service_role;

ALTER TABLE public.kpi_goals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "kpi_goals owner select" ON public.kpi_goals;
CREATE POLICY "kpi_goals owner select"
  ON public.kpi_goals FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "kpi_goals owner insert" ON public.kpi_goals;
CREATE POLICY "kpi_goals owner insert"
  ON public.kpi_goals FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "kpi_goals owner update" ON public.kpi_goals;
CREATE POLICY "kpi_goals owner update"
  ON public.kpi_goals FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "kpi_goals owner delete" ON public.kpi_goals;
CREATE POLICY "kpi_goals owner delete"
  ON public.kpi_goals FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP TRIGGER IF EXISTS trg_kpi_goals_updated_at ON public.kpi_goals;
CREATE TRIGGER trg_kpi_goals_updated_at
  BEFORE UPDATE ON public.kpi_goals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

COMMIT;
