-- Devolve EXECUTE a `authenticated` nas funcoes que servem de validadora para
-- CHECK constraint de tabela que o app escreve direto.
--
-- Causa raiz: `20261210160000_revoga_execute_das_rotinas_internas.sql` fechou
-- 149 rotinas pelo criterio "nenhuma funcao executavel a chama", mas nao
-- considerou expressao de CHECK: constraint executa com o role que faz o DML,
-- entao quem insere/atualiza precisa de EXECUTE na funcao citada pela CHECK.
--
-- Efeito medido em 2026-12-11 (pmzxbffnbenkmzpnbehb), antes desta migration:
--   arm_disarm_states.arm_days_valid   -> array_days_valid           42501
--   notification_configs.notif_days_valid -> array_days_valid        42501
--   admission_ledger_windows.admission_counts_closed -> admission_counts_sum    42501
--   admission_ledger_windows.admission_counts_shape  -> admission_counts_valid  42501
-- O app grava nas tres tabelas com o JWT do usuario (useArmDisarm,
-- configuracoes de notificacao e o ledger de admissao), logo qualquer
-- agendamento com dias deixava de salvar.
--
-- As funcoes sao IMMUTABLE, sem efeito colateral e sem acesso a tabela: expor o
-- EXECUTE nao amplia superficie de ataque, apenas permite a validacao.

BEGIN;

GRANT EXECUTE ON FUNCTION public.array_days_valid(integer[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admission_counts_sum(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admission_counts_valid(jsonb) TO authenticated;

COMMIT;

-- rollback:
--   REVOKE EXECUTE ON FUNCTION public.array_days_valid(integer[]) FROM authenticated;
--   REVOKE EXECUTE ON FUNCTION public.admission_counts_sum(jsonb) FROM authenticated;
--   REVOKE EXECUTE ON FUNCTION public.admission_counts_valid(jsonb) FROM authenticated;
