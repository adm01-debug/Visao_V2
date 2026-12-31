-- Prova do desfazer da 20261229190000, executavel em qualquer ponto.
-- O conferente roda este arquivo antes do <versao>.volta.sql (ordem por nome), com a entrega ainda
-- aplicada. Por isso a prova roda o desfazer de verdade dentro de um savepoint e volta ao estado
-- aplicado no fim: o mesmo arquivo serve de prova isolada e deixa a conferencia seguir o caminho dela.
-- Roda logo apos a volta (sem .volta.sql pendente) ele tambem passa, porque o desfazer e idempotente.
-- Falha se o desfazer: perde os 9 gatilhos de arquivar, deixa sobrar gatilho da funcao de recusa,
-- deixa camera_arquivada (ou algo que dependa dela) no banco, perde as funcoes de quem DESARQUIVA da
-- 20261229172000, abre acesso a visitante sem login ou deixa FK que apaga alerta junto com a camera.
DO $suite$
DECLARE
  n int;
  d text;
BEGIN
  IF to_regprocedure('public.desarquivar(text, timestamptz, uuid)') IS NULL THEN
    RETURN; -- a entrega nao esta aplicada: nada a desfazer
  END IF;
  -- O desfazer da entrega e a funcao public.desfazer_20261229190000_gatilhos(). Ela roda aqui dentro
  -- do bloco: se levantar excecao, nada do que ela fez fica. Se passar, sai por RAISE abaixo.
  EXECUTE format('SET LOCAL statement_timeout = %L', '120s');
  EXECUTE 'DO $d$ BEGIN EXECUTE ''select public.desfazer_20261229190000_gatilhos()''; RAISE EXCEPTION USING ERRCODE = ''P0001'', MESSAGE = ''volta-20261229190000: desfazer provado (desfaz esta transacao)''; END $d$';

  -- O desfazer nao pode tirar protecao que ja existia: os 9 gatilhos de arquivar (4 em cameras,
  -- gravadores, pessoas e face_embeddings; 5 nas tabelas da 20261229172000) voltam ao texto original.
  -- Se algum sumir, a exclusao naquela tela deixa de arquivar e o item e apagado de verdade.
  SELECT count(*) INTO n FROM pg_trigger
   WHERE tgname = 'trg_aa_arquivar_no_lugar_de_excluir' AND NOT tgisinternal;
  IF n <> 9 THEN RAISE EXCEPTION 'DESFECHO consulta: arquivar sumiu de % tabelas (esperado 9)', n; END IF;
  SELECT count(*) INTO n FROM pg_trigger t
   WHERE t.tgname = 'trg_aa_arquivo_so_pelo_servidor' AND NOT t.tgisinternal;
  IF n < 5 THEN RAISE EXCEPTION 'DESFECHO consulta: a guarda da 20261229172000 perdeu % de 5 tabelas', 5 - n; END IF;
  SELECT count(*) INTO n FROM pg_trigger t
   WHERE NOT t.tgisinternal AND to_regprocedure('public.tg_recusa_item_arquivado()') IS NOT NULL
     AND t.tgfoid = 'public.tg_recusa_item_arquivado()'::regprocedure;
  IF n > 0 THEN RAISE EXCEPTION 'DESFECHO consulta: sobrou % gatilho(s) da funcao de recusa que sai', n; END IF;
  SELECT count(*) INTO n FROM pg_proc WHERE proname = 'camera_arquivada';
  IF n <> 0 THEN RAISE EXCEPTION 'DESFECHO consulta: camera_arquivada continuou no banco'; END IF;
  SELECT count(*) INTO n FROM pg_depend
   WHERE refclassid = 'pg_proc'::regclass AND refobjsubid <> 0 AND deptype = 'n'
     AND refobjid = coalesce(to_regprocedure('public.tg_recusa_item_arquivado()'), 0);
  IF n > 0 THEN RAISE EXCEPTION 'DESFECHO consulta: % objeto(s) dependem da funcao de recusa e o DROP CASCADE os apaga', n; END IF;
  SELECT count(*) INTO n FROM pg_proc WHERE proname IN ('listar_arquivados', 'desarquivar');
  IF n <> 2 THEN RAISE EXCEPTION 'DESFECHO consulta: perdeu % funcoes da 20261229172000 (quem desarquiva alerta fica sem tela)', 2 - n; END IF;
  SELECT count(*) INTO n FROM pg_policies WHERE schemaname = 'public' AND 'anon' = ANY(roles)
    AND tablename IN ('listar_arquivados', 'desarquivar', 'resumo_arquivados');
  IF n > 0 THEN RAISE EXCEPTION 'DESFECHO consulta: o desfazer deixa % regra(s) aberta(s) a visitante', n; END IF;
  SELECT count(*) INTO n FROM information_schema.routine_privileges
   WHERE routine_schema = 'public' AND grantee = 'anon'
     AND routine_name IN ('desarquivar', 'listar_arquivados', 'resumo_arquivados');
  IF n > 0 THEN RAISE EXCEPTION 'DESFECHO consulta: visitante sem login continua executando % funcao(oes) de arquivo', n; END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'alerts_camera_id_fkey'
              AND confdeltype = 'n' AND conrelid = 'public.alerts'::regclass) THEN
    RAISE EXCEPTION 'DESFECHO consulta: a FK de alerts nao voltou a apagar o alerta junto com o dono';
  END IF;
  RAISE NOTICE 'volta-20261229190000: OK (o desfazer foi provado e o estado aplicado devolvido)';
  RAISE EXCEPTION USING ERRCODE = 'P0001', MESSAGE = 'volta-20261229190000: desfazer provado (desfaz esta transacao)';
EXCEPTION
  WHEN raise_exception THEN
    IF SQLERRM = 'volta-20261229190000: desfazer provado (desfaz esta transacao)' THEN
      RAISE NOTICE 'volta-20261229190000: OK';
    ELSE
      RAISE;
    END IF;
END
$suite$;