-- Volta da 20261231090000_e128_registro_conciliado.sql
--
-- Tira do registro EXATAMENTE as versoes que aquela migration inseriu. A lista e
-- a mesma de supabase/e128/versoes_confirmadas.sqlinc, embutida aqui para nao
-- depender de lermos arquivo em producao. Nao toca em nada que existia antes.
--
-- Cuidado: depois de desfazer, o registro volta a nao saber de 469 versoes. Se
-- alguem rodar `db push` ou o canal da #959 nesse estado, ele reaplica esse DDL.
-- Desfazer so faz sentido se o objetivo for reconstruir a lista do zero.
BEGIN;

DO $e128$
DECLARE
  antes int;
  removidas int;
BEGIN
  SELECT count(*) INTO antes FROM supabase_migrations.schema_migrations;

  IF to_regclass('supabase_migrations.e128_inseridas') IS NULL THEN
    RAISE NOTICE 'E128 volta: nada a desfazer';
    RETURN;
  END IF;
  DELETE FROM supabase_migrations.schema_migrations
  WHERE version IN (SELECT version FROM supabase_migrations.e128_inseridas)
    AND version <> '20261231090000';
  GET DIAGNOSTICS removidas = ROW_COUNT;
  DROP TABLE supabase_migrations.e128_inseridas;

  RAISE NOTICE 'E128 volta: % no registro antes, % removidas, % restantes', antes, removidas, antes - removidas;
END
$e128$;

COMMIT;
