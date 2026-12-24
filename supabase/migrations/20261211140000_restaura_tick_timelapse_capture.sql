-- ROLLBACK: `select cron.unschedule('tick-timelapse-capture-mark');`
--
-- N-### — regressao real: a 20261205161000_agenda_timelapse_capture trocou o
-- comando do job `timelapse-capture-tick` para chamar a edge `timelapse-capture`
-- em vez de `tick_timelapse_capture()`, pensando que a funcao de banco era so
-- burocracia morta ("so avanca last_capture_at; nenhum processo le"). Na
-- verdade ela era a UNICA coisa que avancava `last_capture_at`: sem ela, toda
-- config nasce com `last_capture_at IS NULL`, a edge filtra
-- `.not('last_capture_at', 'is', null)` e NUNCA captura nada -- confirmado em
-- producao: 0 configs hoje, mas qualquer config criada a partir de agora fica
-- muda para sempre. A migration que tentou "consertar" (edge consumidora)
-- descreve a propria funcao como responsavel por gravar a marcacao; ela so
-- parou de ser chamada.
--
-- Fix: devolve o tick como job proprio, independente do job que chama a edge
-- (ambos rodando a cada minuto). `tick_timelapse_capture()` decide, por
-- config, se o minuto bate com o intervalo e grava `last_capture_at = now()`;
-- a edge `timelapse-capture` (job `timelapse-capture-tick`, inalterado)
-- continua consumindo essa marcacao para gravar o snapshot.

BEGIN;

DO $jobs$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'tick-timelapse-capture-mark') THEN
    PERFORM cron.alter_job(
      (SELECT jobid FROM cron.job WHERE jobname = 'tick-timelapse-capture-mark'),
      schedule => '* * * * *',
      command  => 'SELECT public.tick_timelapse_capture();'
    );
  ELSE
    PERFORM cron.schedule(
      'tick-timelapse-capture-mark',
      '* * * * *',
      'SELECT public.tick_timelapse_capture();'
    );
  END IF;
  RAISE NOTICE 'job tick-timelapse-capture-mark agendado';
END
$jobs$;

COMMIT;
