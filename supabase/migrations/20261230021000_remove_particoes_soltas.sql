-- E120 (N-277) — Remove as tabelas mensais que sobraram da antiga divisão
-- por mês de plate_detections e recognition_logs.
--
-- Estado medido em produção em 30/12/2026 (via Management API, count(*) exato,
-- não estimativa):
--   • 18 tabelas mensais em public (plate_detections_m2026_05 .. _12,
--     recognition_logs_m2026_05 .. _12 e as de 2027), TODAS soltas (nenhuma
--     ligada por pg_inherits a um pai particionado);
--   • 0 (zero) linhas em todas as 18;
--   • nenhuma view, tabela materializada ou função as referencia
--     (pg_depend só mostra objetos internos: índices, defaults, constraints,
--     policies e o próprio tipo composto);
--   • as duas principais (plate_detections, recognition_logs) são tabelas
--     simples (relkind='r'), não particionadas — não são tocadas aqui.
--
-- A migration não é "apaga o que achar": ela reconfere tudo acima no momento
-- de rodar e ABORTA inteira se qualquer tabela mensal tiver linha ou se
-- estiver ligada a um pai. Assim, se a produção mudou desde a medição, nada é
-- apagado.
--
-- Decisão D09: opção (A), apagar agora porque estão vazias. O caminho seguro
-- da decisão (sem resposta do dono) é justamente deixar a migration pronta em
-- PR aberta e NÃO aplicar — é o que esta PR faz.

BEGIN;

DO $$
DECLARE
  v_com_linhas text[] := '{}';
  v_ligadas    text[] := '{}';
  v_tbl        text;
  v_n          bigint;
BEGIN
  FOR v_tbl IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND (
        c.relname LIKE 'plate\_detections\_m%'
        OR c.relname LIKE 'recognition\_logs\_m%'
      )
    ORDER BY c.relname
  LOOP
    EXECUTE format('SELECT count(*) FROM public.%I', v_tbl) INTO v_n;
    IF v_n > 0 THEN
      v_com_linhas := v_com_linhas || v_tbl;
    END IF;

    IF EXISTS (
      SELECT 1
      FROM pg_inherits i
      JOIN pg_class c ON c.oid = i.inhrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relname = v_tbl
    ) THEN
      v_ligadas := v_ligadas || v_tbl;
    END IF;
  END LOOP;

  IF array_length(v_com_linhas, 1) > 0 THEN
    RAISE EXCEPTION
      'E120 abortada: % tabela(s) mensal(is) têm linhas e não podem ser apagadas: %',
      array_length(v_com_linhas, 1), array_to_string(v_com_linhas, ', ');
  END IF;

  IF array_length(v_ligadas, 1) > 0 THEN
    RAISE EXCEPTION
      'E120 abortada: % tabela(s) mensal(is) estão ligadas a um pai particionado: %',
      array_length(v_ligadas, 1), array_to_string(v_ligadas, ', ');
  END IF;
END
$$;

-- Só chega aqui se todas estavam vazias e soltas. DROP sem CASCADE de
-- propósito: se algo externo depender, a migration falha em vez de levar o
-- dependente junto.
DO $$
DECLARE
  v_tbl text;
BEGIN
  FOR v_tbl IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND (
        c.relname LIKE 'plate\_detections\_m%'
        OR c.relname LIKE 'recognition\_logs\_m%'
      )
    ORDER BY c.relname
  LOOP
    EXECUTE format('DROP TABLE public.%I', v_tbl);
    RAISE NOTICE 'E120: removida public.%', v_tbl;
  END LOOP;
END
$$;

-- Os dois jobs que cuidavam da estrutura que não existe mais. Os nomes são
-- exatamente os medidos em cron.job em 30/12/2026. unschedule() ignora nome
-- inexistente (é DELETE em cron.job), então roda limpo nos dois casos.
SELECT cron.unschedule(jobname)
FROM cron.job
WHERE jobname IN ('drain-default-partitions-daily', 'partition-backlog-sampler');

COMMIT;

-- ROLLBACK: as tabelas eram vazias e sem uso, não há o que restaurar a partir
-- do dado. Para desfazer a estrutura, basta recriar as mensais como tabelas
-- simples com as policies de isolamento por usuário (as mesmas das principais);
-- os jobs voltam com o agendamento registrado no histórico desta PR.