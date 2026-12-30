-- Desfazer de 20261218120000_corrige_guarda_x2_da_prova_adversarial.sql
-- A funcao nasceu nesta migration (#668): nao havia versao anterior para
-- devolver. Desfazer = remover a funcao de prova.
-- Risco aceito: as rotinas *_selftest rodam a partir de lista; quem chamar
-- este nome depois do desfazer recebe "function does not exist".
\set ON_ERROR_STOP on
BEGIN;
DROP FUNCTION IF EXISTS public.acknowledgement_decay_selftest();
COMMIT;
