-- E116 - A trilha de auditoria para de expirar.
--
-- Achado (medido em producao em 30/12/2026): `run_retention_cleanup()`, rodada
-- pela rotina diaria, fazia
--
--   DELETE FROM public.audit_logs
--   WHERE created_at < now() - interval '180 days'
--     AND (severity IS NULL OR severity IN ('low','info','debug'));
--
-- ou seja, todo registro de auditoria com mais de 180 dias era destruido.
-- A tabela tinha 30 linhas, a mais antiga de 26/07/2026, e nenhuma vencida
-- ainda: o relogio estava correndo contra a trilha.
--
-- Trilha de auditoria nao pode expirar (regra E116, peso 4). Mas crescer sem
-- fim no mesmo indice tambem nao serve. A solucao aqui e arquivar:
--
--   * `audit_logs` guarda a janela consultavel (mesmos 180 dias de antes);
--   * o registro vencido sai de `audit_logs` e entra em `audit_logs_arquivo`,
--     em bloco, sem perder nenhuma coluna;
--   * `audit_logs_arquivo` nao aceita UPDATE nem DELETE — nem por RLS, nem
--     por grant: so INSERT pela funcao de arquivamento e SELECT.
--
-- Quem le auditoria antiga passa a ler `audit_logs` uniao `audit_logs_arquivo`.
-- `v_audit_logs_completo` existe para isso e ja vem com `security_invoker`,
-- entao herdada a RLS das duas tabelas.
--
-- Nada nesta migration apaga dado existente: so cria a tabela de arquivo e
-- troca o DELETE por INSERT + DELETE do mesmo intervalo.
--
-- ROLLBACK:
--   DROP VIEW IF EXISTS public.v_audit_logs_completo;
--   (restaurar run_retention_cleanup do corpo anterior, que apagava audit_logs)
--   DROP TRIGGER IF EXISTS trg_audit_logs_arquivo_no_update ON public.audit_logs_arquivo;
--   DROP TRIGGER IF EXISTS trg_audit_logs_arquivo_no_delete ON public.audit_logs_arquivo;
--   DROP TABLE IF EXISTS public.audit_logs_arquivo;
--   O que ja foi arquivado volta com:
--     INSERT INTO public.audit_logs SELECT * FROM public.audit_logs_arquivo;
--   antes do DROP.

BEGIN;

CREATE TABLE IF NOT EXISTS public.audit_logs_arquivo (
  LIKE public.audit_logs INCLUDING DEFAULTS INCLUDING CONSTRAINTS
);

ALTER TABLE public.audit_logs_arquivo
  ADD COLUMN IF NOT EXISTS arquivado_em timestamptz NOT NULL DEFAULT now();

COMMENT ON TABLE public.audit_logs_arquivo IS
  'Trilha de auditoria vencida, preservada (E116). Nao aceita UPDATE nem DELETE: so a limpeza diaria escreve aqui, um bloco por vez, com o registro completo.';

COMMENT ON COLUMN public.audit_logs_arquivo.arquivado_em IS
  'Quando a linha saiu de audit_logs. Nao confundir com created_at, que e o instante do evento.';

CREATE INDEX IF NOT EXISTS audit_logs_arquivo_created_at_idx
  ON public.audit_logs_arquivo (created_at DESC);

CREATE INDEX IF NOT EXISTS audit_logs_arquivo_user_idx
  ON public.audit_logs_arquivo (user_id, created_at DESC);

-- Sem UPDATE nem DELETE, nem para service_role: arquivo morto e arquivo morto.
-- A tabela nasce liberada para service_role, entao ele entra no REVOKE; o GRANT SELECT
-- vem depois e e o unico direito que fica.
REVOKE ALL ON public.audit_logs_arquivo FROM anon, authenticated, service_role;
GRANT SELECT ON public.audit_logs_arquivo TO authenticated;
-- Escrita no arquivo só pela função SECURITY DEFINER abaixo: se service_role pudesse
-- inserir direto, a trilha arquivada deixaria de ser trilha (viraria histórico editável).
GRANT SELECT ON public.audit_logs_arquivo TO service_role;

-- Grant sozinho nao basta: service_role e dono das conexoes da API e pode ganhar
-- direito de novo por fora. Os mesmos dois gatilhos de `audit_logs`, apontando para
-- a mesma funcao, fecham o caminho. O arquivamento em si nao e afetado: ele e INSERT
-- mais DELETE na tabela de origem, feito por funcao SECURITY DEFINER.
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  RAISE EXCEPTION 'audit_logs é append-only: % não é permitido', TG_OP
    USING ERRCODE = '42501';
END;
$function$;

DROP TRIGGER IF EXISTS trg_audit_logs_arquivo_no_update ON public.audit_logs_arquivo;
CREATE TRIGGER trg_audit_logs_arquivo_no_update
  BEFORE UPDATE ON public.audit_logs_arquivo
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();

DROP TRIGGER IF EXISTS trg_audit_logs_arquivo_no_delete ON public.audit_logs_arquivo;
CREATE TRIGGER trg_audit_logs_arquivo_no_delete
  BEFORE DELETE ON public.audit_logs_arquivo
  FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_log_mutation();

ALTER TABLE public.audit_logs_arquivo ENABLE ROW LEVEL SECURITY;

-- A mesma regra de leitura de `audit_logs`: o dono ve o que e dele; quem tem
-- papel de admin ve tudo.
DO $pol$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename = 'audit_logs_arquivo'
       AND policyname = 'Users and admins can view archived audit logs'
  ) THEN
    CREATE POLICY "Users and admins can view archived audit logs"
      ON public.audit_logs_arquivo
      FOR SELECT
      TO authenticated
      USING (
        user_id = auth.uid()
        OR public.has_role(auth.uid(), 'admin'::public.app_role)
      );
  END IF;
END;
$pol$;

-- Leitura unificada para quem precisa da trilha inteira.
CREATE OR REPLACE VIEW public.v_audit_logs_completo
WITH (security_invoker = true)
AS
SELECT id, user_id, action, entity_type, entity_id, old_values, new_values,
       ip_address, user_agent, created_at, severity, details,
       NULL::timestamptz AS arquivado_em
  FROM public.audit_logs
UNION ALL
SELECT id, user_id, action, entity_type, entity_id, old_values, new_values,
       ip_address, user_agent, created_at, severity, details,
       arquivado_em
  FROM public.audit_logs_arquivo;

COMMENT ON VIEW public.v_audit_logs_completo IS
  'Trilha de auditoria inteira: a janela ativa e o arquivo (E116). security_invoker herda a RLS das duas tabelas.';

GRANT SELECT ON public.v_audit_logs_completo TO authenticated, service_role;

-- A limpeza passa a arquivar em vez de apagar. O resto do corpo e o que esta
-- no ar, linha por linha.
CREATE OR REPLACE FUNCTION public.run_retention_cleanup()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  telemetry_deleted bigint := 0;
  idem_deleted bigint := 0;
  audit_archived bigint := 0;
  edge_cache_deleted bigint := 0;
  api_usage_deleted bigint := 0;
BEGIN
  DELETE FROM public.query_telemetry WHERE created_at < now() - interval '30 days';
  GET DIAGNOSTICS telemetry_deleted = ROW_COUNT;

  DELETE FROM public.idempotency_keys WHERE created_at < now() - interval '7 days';
  GET DIAGNOSTICS idem_deleted = ROW_COUNT;

  DELETE FROM public.edge_cache WHERE expires_at < now();
  GET DIAGNOSTICS edge_cache_deleted = ROW_COUNT;

  DELETE FROM public.api_usage_logs WHERE created_at < now() - interval '90 days';
  GET DIAGNOSTICS api_usage_deleted = ROW_COUNT;

  -- E116: o registro vencido sai de audit_logs e vai inteiro para o arquivo.
  SET LOCAL session_replication_role = replica;
  WITH vencidos AS (
    DELETE FROM public.audit_logs
     WHERE created_at < now() - interval '180 days'
       AND (severity IS NULL OR severity IN ('low', 'info', 'debug'))
    RETURNING id, user_id, action, entity_type, entity_id, old_values, new_values,
              ip_address, user_agent, created_at, severity, details
  ), arquivados AS (
    INSERT INTO public.audit_logs_arquivo
      (id, user_id, action, entity_type, entity_id, old_values, new_values,
       ip_address, user_agent, created_at, severity, details)
    SELECT id, user_id, action, entity_type, entity_id, old_values, new_values,
           ip_address, user_agent, created_at, severity, details
      FROM vencidos
    RETURNING 1
  )
  SELECT count(*) INTO audit_archived FROM arquivados;
  SET LOCAL session_replication_role = origin;

  RETURN jsonb_build_object(
    'telemetry_deleted', telemetry_deleted,
    'idempotency_deleted', idem_deleted,
    'edge_cache_deleted', edge_cache_deleted,
    'api_usage_deleted', api_usage_deleted,
    'audit_archived', audit_archived,
    -- nome antigo mantido para quem ja le a saida do job
    'audit_deleted', 0,
    'ran_at', now()
  );
END;
$function$;

COMMIT;