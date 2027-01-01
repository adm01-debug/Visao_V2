-- PROVA E220: migration quebrada de proposito (PR de teste, nao juntar)
BEGIN;
SELECT * FROM tabela_inexistente_e220;
COMMIT;
-- ROLLBACK: apagar supabase/migrations/20270101140000_prova_e220_quebrada.sql (arquivo so de teste, nao contem DDL)
