-- Desfazer de 20261229033000_authorize_stream_read_e142.sql
-- A migration cria so a funcao authorize_stream_read(text, uuid) e os grants dela.
-- A volta remove a funcao (e os grants somem junto). Nenhuma tabela, coluna ou
-- dado e tocado. A edge ingest-auth passa a receber erro ao chamar a funcao e a
-- recusar a leitura do stream (fecha o que a migration abria).
\set ON_ERROR_STOP on
BEGIN;
DROP FUNCTION IF EXISTS public.authorize_stream_read(text, uuid);
COMMIT;
