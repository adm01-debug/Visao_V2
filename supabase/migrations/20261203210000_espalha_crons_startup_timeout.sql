-- N-xxx — bloco NEUTRALIZADO: o corpo original foi superado por migrations
-- posteriores e nao deve mais mudar nada em producao.
--
-- O corpo original (2026-12-03) tentava resolver `job startup timeout` mudando o
-- `schedule` de 25 jobs pelo `jobid`. A premissa escrita no proprio cabecalho do
-- arquivo — "cada job mantem a FREQUENCIA e so muda a fase em relacao ao minuto
-- zero" — nao vale para `* * * * *`: esse padrao nao tem fase para deslocar. Os
-- nove jobs de minuto viraram `N * * * *` e a frequencia caiu 60x, alem de jogar
-- sete jobs de 15 min e nove diarios no mesmo minuto cheio.
--
-- O que superou este arquivo:
--   * `20261211100000_restaura_cadencia_por_minuto_dos_crons.sql` devolveu o
--     `* * * * *` dos oito jobs nomeados.
--   * `20261212233000_tique_do_minuto_consolidado.sql` desagendou os dez jobs de
--     minuto (inclusive `timelapse-capture-tick` e `avaliar-regras-de-automacao`)
--     e os consolidou em `tique-crons-um-minuto`, um inicio por minuto, que cobre
--     as mesmas rotinas.
--
-- Estado conferido em producao em 2026-12-29 (`cron.job`): 70 jobs, exatamente 1
-- com `* * * * *` (`tique-crons-um-minuto`), os oito de 15 min nos minutos 0 a 6
-- (`0-59/15` ate `6-59/15`) e os diarios das 03:00 espalhados entre os minutos 2
-- e 55. Nenhum job esta em `N * * * *`, ou seja, o dano que este arquivo causou
-- nao existe mais.
--
-- Por isso o corpo fica vazio de efeito: manter os `cron.alter_job` por `jobid`
-- so criaria risco de mexer em outro job que herdou o numero. O arquivo continua
-- existindo porque outras migrations e scripts o citam pelo nome.
--
-- Idempotente: nao toca em `cron.job`.

BEGIN;

DO $neutralizado$
BEGIN
  RAISE NOTICE '20261203210000_espalha_crons_startup_timeout neutralizada: substituida por 20261211100000 (restaura a cadencia de minuto) e 20261212233000 (consolida o tique do minuto em tique-crons-um-minuto).';
END
$neutralizado$;

COMMIT;

-- ROLLBACK: nada a desfazer — este arquivo nao altera mais nenhum objeto.