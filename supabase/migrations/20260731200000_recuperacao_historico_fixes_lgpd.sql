BEGIN;

-- RECUPERACAO DE HISTORICO — nao reaplica nada.
--
-- Versao 20260731200000 registrada em 31/Jul/2026 sem arquivo correspondente no
-- repositorio. Mesma situacao das duas anteriores.
--
-- Efeitos originais conferidos no banco em 05/Dez/2026:
--   01  delete_user_data expandida de 7 para 50 tabelas  -> procsrc com 5280
--       caracteres, cobre alerts e as demais orfas de LGPD;
--   02  6 FK NOT VALID validadas                        -> 0 FK NOT VALID;
--   04  admission_ledger_selftest_verified() criada     -> existe;
--   07  alert_type ganhou relay_purge_stalled           -> enum com 15 valores.

SELECT 'recuperacao-de-historico: nada a aplicar (ja efetivado em producao)' AS nota;

COMMIT;

-- ROLLBACK:
-- Nada a desfazer: a migration nao altera o banco.