-- Desfazer de 20261218100000_kpi_goals_metas_de_produtividade.sql
-- Derruba a tabela e tudo que nasceu com ela (indice, policies, trigger).
-- Recusa se houver meta cadastrada: apagar tabela com dado nao e "desfazer".
\set ON_ERROR_STOP on
BEGIN;
DO $g$
BEGIN
  IF to_regclass('public.kpi_goals') IS NULL THEN
    RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM public.kpi_goals) THEN
    RAISE EXCEPTION 'desfazer recusado: kpi_goals tem dado';
  END IF;
END
$g$;
DROP TRIGGER IF EXISTS trg_kpi_goals_updated_at ON public.kpi_goals;
DROP TABLE IF EXISTS public.kpi_goals;
COMMIT;
