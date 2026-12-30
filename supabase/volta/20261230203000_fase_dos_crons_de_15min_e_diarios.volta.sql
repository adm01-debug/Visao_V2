\set ON_ERROR_STOP on
-- Desfazer de 20261230203000_fase_dos_crons_de_15min_e_diarios.
--
-- Aquela migration saiu do segundo zero do minuto, que disputava worker, e
-- espalhou a fase de 6 jobs de 15 minutos e de 9 jobs diarios. A frequencia
-- nunca mudou: `*/15` continua quatro vezes por hora.
--
-- Medido em producao antes de escrever este arquivo (cron.job):
--   15 min  escalate-stale-maintenance-alerts  0-59/15    relay-reliability-check      1-59/15
--           visao-csp-anomaly-check           2-59/15    preview-telemetry-alert-15min 3-59/15
--           glacier-stuck-monitor-15min       4-59/15    storage-tiering-orchestrator-15min 5-59/15
--   diarios 03:00..23 3      (os 9 diarios)
-- Os 9 jobs de `* * * * *` NAO sao tocados por esta migration nem por sua
-- volta: eles nao tem fase, e mexer neles repete o incidente da 20261211100000.
--
-- ATENCAO: voltar aqui devolve todos os jobs para o segundo zero. E defensavel
-- so se a fase nova causar algum problema; o 15/10% de `job startup timeout`
-- (medido em cron.job_run_details, 7 dias) volta junto.
--
-- O job e achado pelo `jobname`, nunca por `jobid` numerico, e o UPDATE em
-- cron.job nao serve (a tabela pertence a supabase_admin). Mesmo padrao da
-- migration de ida: cron.alter_job dentro de FROM (SELECT ...), que nao chama
-- a funcao nenhuma vez quando o job nao existe.

BEGIN;

DO $fases$
DECLARE
  v_alvo record;
  v_erros text[] := '{}';
BEGIN
  FOR v_alvo IN
    SELECT *
      FROM (VALUES
        ('escalate-stale-maintenance-alerts',     '*/15 * * * *'),
        ('relay-reliability-check',               '*/15 * * * *'),
        ('visao-csp-anomaly-check',               '*/15 * * * *'),
        ('preview-telemetry-alert-15min',         '*/15 * * * *'),
        ('glacier-stuck-monitor-15min',           '*/15 * * * *'),
        ('storage-tiering-orchestrator-15min',    '*/15 * * * *'),
        ('prune-preview-telemetry-daily',         '0 3 * * *'),
        ('timelapse-purge-daily',                 '0 3 * * *'),
        ('purge-bandwidth-samples-daily',         '0 3 * * *'),
        ('purge-agent-relay-tasks',               '0 3 * * *'),
        ('prune-edge-function-error-audit-daily', '0 3 * * *'),
        ('prune-cron-watchdog-escalations-daily', '0 3 * * *'),
        ('prune-cron-watchdog-runs-daily',        '0 3 * * *'),
        ('cleanup-old-test-events',               '0 3 * * *'),
        ('ensure-future-partitions',              '0 3 * * *')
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
    RAISE EXCEPTION 'volta nao aplicada: %', array_to_string(v_erros, ' | ');
  END IF;
END
$fases$;

COMMIT;
