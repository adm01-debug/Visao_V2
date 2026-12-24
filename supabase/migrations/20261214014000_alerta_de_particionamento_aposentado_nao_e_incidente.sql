-- ============================================================================
-- Alerta de particionamento aposentado nao e incidente
--
-- Causa: `public.get_maintenance_alert_status()` reporta a rotina
-- `partition_maintenance` pela ultima linha de `partition_maintenance_runs`.
-- Quando o particionamento e aposentado (nao existe mais tabela particionada em
-- `public` com coluna `user_id`), essa tabela para de receber linha e a funcao
-- passa a devolver `severity='critical'` com "sem execucao na janela de 48h"
-- para uma rotina que **nao existe mais** - alerta fantasma eterno no painel.
--
-- Correcao: a rotina `partition_maintenance` so entra no relatorio se houver
-- particionamento vivo. `partition_drain` e `partition_quarantine` continuam
-- sendo reportados sempre (sao os drenos que precisam rodar mesmo depois da
-- aposentadoria, para esvaziar o que ficou).
--
-- Recuperado da branch `claude/fix-alerta-particionamento-fantasma-20261213-0640`
-- (06:40 de 2026-12-13): das duas migrations daquela branch, a de escalada ja
-- foi levada pela #609 (15:00) e a de cobranca pela #607 (14:00); esta funcao
-- era a unica parte sem equivalente e ficou sem PR.
-- ============================================================================

--
-- ROLLBACK:
--   Reinstala a definicao ANTERIOR da funcao, que esta em
--   supabase/migrations/20260726162557_5a851bad-5f2e-4b7f-9f4b-8d0a0b7f2c11.sql
--   (CREATE OR REPLACE de public.get_maintenance_alert_status()). Reaplique SO o
--   CREATE OR REPLACE daquele arquivo; as demais migracoes vizinhas criam
--   objetos que ja existem no banco migrado e abortariam a transacao.
--   Efeito: a rotina `partition_maintenance` volta a aparecer como `critical`
--   quando nao ha particionamento vivo (alerta fantasma).
--
-- ============================================================================

BEGIN;
CREATE OR REPLACE FUNCTION public.get_maintenance_alert_status()
RETURNS TABLE(routine text, ran_at timestamptz, severity text, reason text)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
-- x.ran_at colide com a coluna de saida `ran_at`; sem a diretiva a funcao so
-- funciona quando a sessao define plpgsql.variable_conflict = use_variable.
#variable_conflict use_column
DECLARE
  stale_hours    constant int := 48;
  backlog_max    constant int := 10000;

  particionamento_vivo boolean;
  rec            record;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'acesso restrito a administradores';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_partitioned_table pt ON pt.partrelid = c.oid
    WHERE n.nspname = 'public'
      AND EXISTS (SELECT 1 FROM pg_attribute a
                  WHERE a.attrelid = c.oid AND a.attname = 'user_id')
  ) INTO particionamento_vivo;

  FOR rec IN
    SELECT 'partition_maintenance'::text AS r, x.ran_at, x.ok, false AS locked_out, 0::bigint AS backlog
    FROM (SELECT ran_at, ok FROM public.partition_maintenance_runs ORDER BY ran_at DESC LIMIT 1) x
    WHERE particionamento_vivo
    UNION ALL
    SELECT 'partition_drain', x.ran_at, x.ok, x.locked_out, COALESCE(x.quarantined,0)::bigint
    FROM (SELECT ran_at, ok, locked_out, quarantined FROM public.partition_drain_runs ORDER BY ran_at DESC LIMIT 1) x
    UNION ALL
    SELECT 'partition_quarantine', x.ran_at, x.ok, x.locked_out, COALESCE(x.total_quarantined,0)::bigint
    FROM (SELECT ran_at, ok, locked_out, total_quarantined FROM public.partition_quarantine_runs ORDER BY ran_at DESC LIMIT 1) x
  LOOP
    routine := rec.r;
    ran_at  := rec.ran_at;

    IF EXTRACT(EPOCH FROM (now() - rec.ran_at)) / 3600.0 > stale_hours THEN
      severity := 'critical'; reason := 'sem execucao na janela de 48h';
    ELSIF NOT rec.ok THEN
      severity := 'critical'; reason := 'ultima execucao falhou';
    ELSIF rec.backlog > backlog_max THEN
      severity := 'critical'; reason := 'backlog acima do limite';
    ELSIF rec.locked_out THEN
      severity := 'warning';  reason := 'execucao adiada por trava concorrente';
    ELSIF rec.backlog > 0 THEN
      severity := 'warning';  reason := 'backlog residual sob controle';
    ELSE
      severity := 'none';     reason := 'saudavel';
    END IF;

    RETURN NEXT;
  END LOOP;
END;
$function$;

COMMIT;
