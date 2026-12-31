-- Prova do desfazer da 20261229190000: depois do volta.sql nao pode sobrar gatilho de arquivar, indice
-- de arquivado nem funcao que dependia de camera_arquivada. Roda logo apos a volta.
DO $suite$
DECLARE
  n int;
BEGIN
  -- O desfazer nao pode tirar protecao que ja existia: os 9 gatilhos de arquivar (4 em cameras,
  -- gravadores, pessoas e face_embeddings; 5 nas tabelas da 20261229172000) voltam ao texto original.
  -- Se algum sumir, a exclusao naquela tela deixa de arquivar e o item e apagado de verdade.
  SELECT count(*) INTO n FROM pg_trigger
   WHERE tgname = 'trg_aa_arquivar_no_lugar_de_excluir' AND NOT tgisinternal;
  IF n <> 9 THEN RAISE EXCEPTION 'DESFECHO consulta: arquivar sumiu de % tabelas (esperado 9)', n; END IF;
  SELECT count(*) INTO n FROM pg_trigger t
   WHERE t.tgname = 'trg_aa_arquivo_so_pelo_servidor' AND NOT t.tgisinternal;
  IF n < 5 THEN RAISE EXCEPTION 'DESFECHO consulta: a guarda da 20261229172000 perdeu % de 5 tabelas', 5 - n; END IF;
  SELECT count(*) INTO n FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_cameras_arquivados';
  IF n <> 0 THEN RAISE EXCEPTION 'DESFECHO consulta: sobrou indice de arquivado'; END IF;
  SELECT count(*) INTO n FROM pg_proc WHERE proname = 'camera_arquivada';
  IF n <> 0 THEN RAISE EXCEPTION 'DESFECHO consulta: camera_arquivada continuou no banco'; END IF;
  SELECT count(*) INTO n FROM pg_proc WHERE proname IN ('listar_arquivados', 'desarquivar');
  IF n <> 2 THEN RAISE EXCEPTION 'DESFECHO consulta: perdeu % funcoes da 20261229172000', 2 - n; END IF;
  RAISE NOTICE 'volta-20261229190000: OK';
END
$suite$;
