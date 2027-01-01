-- Volta da 20261229033000_authorize_stream_read_e142.
-- So remove a funcao que a ida criou; nao mexe em tabela, coluna nem dado.

BEGIN;

DROP FUNCTION IF EXISTS public.authorize_stream_read(text, uuid);

COMMIT;
