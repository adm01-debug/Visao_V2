BEGIN;

-- RECUPERACAO DE HISTORICO — nao reaplica nada.
--
-- A versao 20260731000000 consta em supabase_migrations.schema_migrations desde
-- 31/Jul/2026, mas o arquivo nunca existiu no repositorio (nenhuma ref do git o
-- tem). Isso trava `supabase db push`, que exige que o historico local case com
-- o remoto.
--
-- O sql exato nao e recuperavel: a coluna `statements` desta versao guarda
-- apenas o resumo em texto, nao o DDL. Este arquivo existe para alinhar o
-- historico; o efeito real ja esta no banco e foi conferido:
--
--   RLS habilitado em 100% das tabelas public;
--   69 cron jobs ativos; 0 FK NOT VALID.
--
-- Resumo original gravado na versao:
--   "Schema VISAO V2 - 165 tabelas auditadas"
--   "RLS habilitado em 100% das tabelas"
--   "383 funcoes verificadas"
--   "69 cron jobs configurados"
--   "Fixes aplicados: block_* SECURITY DEFINER, REVOKE anon 164 tabelas,
--    triggers duplicados user_roles removidos, 5 indices criados"

SELECT 'recuperacao-de-historico: nada a aplicar (ja efetivado em producao)' AS nota;

COMMIT;

-- ROLLBACK:
-- Nada a desfazer: a migration nao altera o banco.