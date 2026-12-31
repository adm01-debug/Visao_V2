-- Prova do desfazer da 20261229190000: depois do volta.sql nao pode sobrar gatilho de arquivar, indice
-- de arquivado nem funcao que dependia de camera_arquivada. Roda logo apos a volta.
DO $suite$
DECLARE
  n int;
BEGIN
  -- Na cameras, gravadores e pessoas o gatilho de arquivar tem de sumir (era desta entrega). Nas 5
  -- tabelas da 20261229172000 ele volta ao texto original: sao gatilhos dela, nao desta entrega.
  SELECT count(*) INTO n FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
   WHERE t.tgname = 'trg_aa_arquivar_no_lugar_de_excluir' AND NOT t.tgisinternal
     AND c.relname IN ('cameras', 'nvrs', 'registered_persons', 'face_embeddings');
  IF n <> 0 THEN RAISE EXCEPTION 'DESFECHO consulta: sobraram % gatilhos de arquivar da entrega', n; END IF;
  SELECT count(*) INTO n FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
   WHERE t.tgname = 'trg_aa_arquivar_no_lugar_de_excluir' AND NOT t.tgisinternal
     AND c.relname IN ('alerts', 'analysis_history', 'recognition_logs', 'zones', 'zone_events');
  IF n <> 5 THEN RAISE EXCEPTION 'DESFECHO consulta: a 20261229172000 perdeu % de 5 gatilhos de arquivar', 5 - n; END IF;
  SELECT count(*) INTO n FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'idx_cameras_arquivados';
  IF n <> 0 THEN RAISE EXCEPTION 'FALHA desfazer: sobrou indice de arquivado'; END IF;
  SELECT count(*) INTO n FROM pg_proc WHERE proname = 'camera_arquivada';
  IF n <> 0 THEN RAISE EXCEPTION 'DESFECHO consulta: camera_arquivada continuou no banco'; END IF;
  SELECT count(*) INTO n FROM pg_proc WHERE proname IN ('listar_arquivados', 'desarquivar');
  IF n <> 2 THEN RAISE EXCEPTION 'DESFECHO consulta: perdeu % funcoes da 20261229172000', 2 - n; END IF;
  RAISE NOTICE 'volta-20261229190000: OK';
END
$suite$;
