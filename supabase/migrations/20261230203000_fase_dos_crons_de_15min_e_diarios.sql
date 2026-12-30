-- N-xxx - seis jobs de 15 minutos e dez diarios ainda partem todos no mesmo
-- segundo do minuto zero, e 10% das execucoes deles morreram em
-- `job startup timeout` (medido em 2026-12-03, `cron.job_run_details`, 7 dias).
--
-- POR QUE UMA MIGRATION NOVA, E NAO REEXECUTAR A 20261203210000:
--   1. A versao 20261203210000 ja consta em `supabase_migrations.schema_migrations`;
--      editar o arquivo nao a reaplica. Na main ele e registro neutro (PR #961).
--   2. O corpo daquela migration espalhava TAMBEM os nove jobs de `* * * * *`
--      para `0 * * * *`...`8 * * * *`. Isso nao desloca a fase: `* * * * *` nao
--      tem fase, e a frequencia caiu 60x. A 20261211100000 desfez a degradacao
--      e a 20261212233000 consolidou o tique do minuto num job so.
--   3. Logo, os jobs de minuto NAO sao tocados aqui - mexer neles hoje repete
--      o incidente da 20261211100000.
--
-- O QUE ESTA MIGRATION FAZ: so as fases que preservam a frequencia.
--   * `*/15 * * * *` passa a `1-59/15` ate `6-59/15` - continua quatro vezes
--     por hora, saindo do segundo zero que disputa worker.
--   * diarios saem das 03:15/03:17 para 03:02/03:04/03:09/03:11/03:13/03:19/
--     03:21/03:23/03:25 - mesma hora, mesmo dia, sem disputa.
--
-- O job e achado pelo `jobname`, nunca pelo `jobid` numerico: o id e sequencial
-- por banco (`cron.alter_job(<numero>)` aborta com `Job <n> does not exist` em
-- banco novo e derrubava o Supabase Preview). `UPDATE cron.job` nao serve: a
-- tabela pertence a `supabase_admin` e a migration roda como `postgres`
-- (`permission denied for table job`). A assinatura de tres argumentos aceita
-- `NULL` no banco sem o job, e `FROM (SELECT ...) AS alvo` faz a funcao nao ser
-- chamada nenhuma vez quando o job nao existe.
--
-- Idempotente: rodar de novo reescreve as mesmas agendas. Nenhuma linha de dado
-- e lida, escrita ou apagada, e nenhuma funcao e alterada.

BEGIN;

DO $fases$
DECLARE
  v_alvo record;
  v_erros text[] := '{}';
BEGIN
  FOR v_alvo IN
    SELECT *
      FROM (VALUES
        ('escalate-stale-maintenance-alerts',     '1-59/15 * * * *'),
        ('relay-reliability-check',               '2-59/15 * * * *'),
        ('visao-csp-anomaly-check',               '3-59/15 * * * *'),
        ('preview-telemetry-alert-15min',         '4-59/15 * * * *'),
        ('glacier-stuck-monitor-15min',           '5-59/15 * * * *'),
        ('storage-tiering-orchestrator-15min',    '6-59/15 * * * *'),
        ('prune-preview-telemetry-daily',         '2 3 * * *'),
        ('timelapse-purge-daily',                 '4 3 * * *'),
        ('purge-bandwidth-samples-daily',         '9 3 * * *'),
        ('purge-agent-relay-tasks',               '11 3 * * *'),
        ('prune-edge-function-error-audit-daily', '13 3 * * *'),
        ('prune-cron-watchdog-escalations-daily', '19 3 * * *'),
        ('prune-cron-watchdog-runs-daily',        '21 3 * * *'),
        ('cleanup-old-test-events',               '23 3 * * *'),
        ('ensure-future-partitions',              '25 3 * * *')
      ) AS t(nome, agenda)
  LOOP
    BEGIN
      PERFORM 1
        FROM (SELECT cron.alter_job(alvo.jobid, v_alvo.agenda, alvo.command)
                FROM (SELECT jobid, command FROM cron.job WHERE jobname = v_alvo.nome) AS alvo) AS aplicado;
    EXCEPTION WHEN OTHERS THEN
      v_erros := array_append(v_erros, v_alvo.nome || ': ' || SQLERRM);
    END;
  END LOOP;

  IF array_length(v_erros, 1) > 0 THEN
    RAISE EXCEPTION 'fases nao aplicadas: %', array_to_string(v_erros, ' | ');
  END IF;
END
$fases$;

COMMIT;
-- ROLLBACK: devolve a fase do minuto zero a cada job. A frequencia nunca foi
-- alterada, entao basta reancorar; estes sao os horarios anteriores a esta
-- migration (levantados de cron.job em producao em 2026-12-30).
-- BEGIN;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'escalate-stale-maintenance-alerts') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'relay-reliability-check') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'visao-csp-anomaly-check') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'preview-telemetry-alert-15min') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'glacier-stuck-monitor-15min') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '*/15 * * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'storage-tiering-orchestrator-15min') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-preview-telemetry-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'timelapse-purge-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'purge-bandwidth-samples-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'purge-agent-relay-tasks') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-edge-function-error-audit-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '15 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-cron-watchdog-escalations-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '17 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'prune-cron-watchdog-runs-daily') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '17 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'cleanup-old-test-events') AS alvo;
-- SELECT cron.alter_job(alvo.jobid, '17 3 * * *', alvo.command) FROM (SELECT jobid, command FROM cron.job WHERE jobname = 'ensure-future-partitions') AS alvo;
-- COMMIT;