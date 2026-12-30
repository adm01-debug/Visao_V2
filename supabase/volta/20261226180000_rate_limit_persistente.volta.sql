-- Desfazer de 20261226180000_rate_limit_persistente.sql
-- Remove as duas funcoes e a tabela do contador. O rateLimit das edges cai
-- sozinho para o modo em memoria (ver rateLimiter.ts), sem derrubar chamada.
\set ON_ERROR_STOP on
BEGIN;
DROP FUNCTION IF EXISTS public.consume_rate_limit(TEXT, INTEGER, INTEGER, TIMESTAMPTZ);
DROP FUNCTION IF EXISTS public.limpar_rate_limit_expirados(TIMESTAMPTZ);
DROP TABLE IF EXISTS public.rate_limit_hits;
COMMIT;
