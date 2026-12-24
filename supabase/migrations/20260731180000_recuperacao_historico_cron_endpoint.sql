BEGIN;

-- RECUPERACAO DE HISTORICO — nao reaplica nada.
--
-- Versao 20260731180000 registrada em 31/Jul/2026 sem arquivo correspondente no
-- repositorio. Mesma situacao da 20260731000000.
--
-- O efeito original (14 cron jobs apontando para o projeto antigo
-- xlzmclcjdncjfdrjxclt migrados para o projeto atual) ja esta efetivado:
-- nenhum cron job do banco aponta para o projeto antigo.

SELECT 'recuperacao-de-historico: nada a aplicar (ja efetivado em producao)' AS nota;

COMMIT;

-- ROLLBACK:
-- Nada a desfazer: a migration nao altera o banco.