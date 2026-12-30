-- 20261203210000_espalha_crons_startup_timeout
-- CONTEUDO NEUTRALIZADO PARA O REGISTRO (E104 / PR #926).
-- A alteracao por jobid da versao original NAO se aplica mais: os ids 31..119 nao
-- correspondem aos jobs citados e o espalhamento por minuto foi superado por
-- 20261211100000 (restaura a cadencia de minuto) e 20261212233000 (consolida o
-- tique do minuto em tique-crons-um-minuto). Esta versao JA CONSTA em producao em
-- supabase_migrations.schema_migrations e precisava existir no repositorio.
DO $neutralizado$
BEGIN
  RAISE NOTICE '20261203210000_espalha_crons_startup_timeout neutralizada: substituida por 20261211100000 e 20261212233000.';
END
$neutralizado$;
