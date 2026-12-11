-- Desativa o cron `ensure-future-partitions-daily`, que roda todo dia sem
-- nenhum efeito util.
--
-- Causa raiz: `ensure_future_partitions(6)` so cria/mantem particoes futuras
-- para tabelas que (a) sao particionadas por range E (b) tem coluna
-- `user_id`. A unica tabela particionada hoje em `public` e `messages`, que
-- nao tem `user_id` - a funcao sempre pula ela
-- (`public.partition_maintenance_runs` mostra `ensured={}, parents={}` em
-- toda execucao). `plate_detections` e `recognition_logs`, os pais
-- originalmente esperados pela funcao, sao tabelas heap simples neste banco
-- (dump/restore logico nunca recriou a hierarquia particionada) - o gate
-- `npm run db:check:partitions` ja trata isso como "particionamento
-- descontinuado", nao erro.
--
-- Resultado: o job gasta um slot de cron e uma linha em
-- `partition_maintenance_runs` todo dia sem manter nada. Desativado aqui.
-- Se `plate_detections`/`recognition_logs` voltarem a ser particionadas no
-- futuro, reagendar com `cron.schedule` (ver rollback).
--
-- rollback:
--   select cron.schedule('ensure-future-partitions-daily', '25 3 * * *',
--     $$SELECT public.ensure_future_partitions(6);$$);

BEGIN;

SELECT cron.unschedule('ensure-future-partitions-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'ensure-future-partitions-daily');

COMMIT;