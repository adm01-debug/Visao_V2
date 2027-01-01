-- Excluir arquiva: regras, execuções, esquemas de alarme, placas e leituras (20261229200000).
--
-- Prova: some das listas e fica guardado; o histórico da regra continua; a placa pode ser cadastrada de
-- novo, e aí desfazer é recusado; o que está arquivado não age; desfazer devolve.
--
-- Roda em transação com ROLLBACK: não deixa usuário nem dado de teste.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('aa000000-0000-4000-8000-000000000001', 'regras-dona@example.invalid'),
  ('aa000000-0000-4000-8000-000000000002', 'regras-adm@example.invalid')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
VALUES ('aa000000-0000-4000-8000-000000000002', 'admin') ON CONFLICT DO NOTHING;
INSERT INTO public.rules (id, user_id, name) VALUES
  ('aa000000-0000-4000-8000-00000000000a', 'aa000000-0000-4000-8000-000000000001', 'Regra');
INSERT INTO public.rule_executions (rule_id, user_id) VALUES
  ('aa000000-0000-4000-8000-00000000000a', 'aa000000-0000-4000-8000-000000000001');
INSERT INTO public.registered_plates (user_id, plate, list_type) VALUES
  ('aa000000-0000-4000-8000-000000000001', 'ARQ1V23', 'blacklist');
INSERT INTO public.plate_detections (user_id, plate, camera_name, confidence, "timestamp")
SELECT 'aa000000-0000-4000-8000-000000000001', 'ARQ1V23', 'x', 0.9, now() - n * interval '30 minutes'
  FROM generate_series(1, 3) n;

DO $suite$
DECLARE
  dona constant uuid := 'aa000000-0000-4000-8000-000000000001';
  adm constant text := 'aa000000-0000-4000-8000-000000000002';
  n int;
  recusou boolean := false;
  lote record;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', dona, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  DELETE FROM public.rules;
  DELETE FROM public.registered_plates;
  DELETE FROM public.plate_detections;
  SELECT (SELECT count(*) FROM public.rules) + (SELECT count(*) FROM public.registered_plates)
       + (SELECT count(*) FROM public.plate_detections) INTO n;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHA sobrou nas listas: %', n; END IF;
  SELECT count(*) INTO n FROM public.rule_executions;
  IF n <> 1 THEN RAISE EXCEPTION 'FALHA o histórico da regra sumiu: %', n; END IF;
  SELECT count(*) INTO n FROM public.resumo_arquivados(ARRAY['plate_detections'], now() - interval '40 minutes');
  IF n <> 1 THEN RAISE EXCEPTION 'FALHA resumo por período: % linhas', n; END IF;
  INSERT INTO public.registered_plates (user_id, plate, list_type) VALUES (dona, 'ARQ1V23', 'whitelist');
  RESET ROLE;

  PERFORM set_config('request.jwt.claims', '{}', true);
  PERFORM public.evaluate_vehicle_recurrence(NULL, NULL);
  SELECT count(*) INTO n FROM public.alerts WHERE user_id = dona AND type = 'recurrent_vehicle';
  IF n <> 0 THEN RAISE EXCEPTION 'FALHA leitura arquivada gerou aviso de recorrência'; END IF;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.listar_arquivados() WHERE dono = dona;
  IF n <> 3 THEN RAISE EXCEPTION 'FALHA lista do administrador: % itens (esperado 3)', n; END IF;
  FOR lote IN SELECT * FROM public.listar_arquivados() WHERE dono = dona LOOP
    BEGIN
      PERFORM public.desarquivar(lote.tabela, lote.arquivado_em, dona);
    EXCEPTION WHEN unique_violation THEN
      recusou := lote.tabela = 'registered_plates' AND SQLERRM LIKE 'Esta placa%';
    END;
  END LOOP;
  IF NOT recusou THEN RAISE EXCEPTION 'FALHA a placa voltou por cima da nova'; END IF;
  RESET ROLE;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', dona, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT (SELECT count(*) FROM public.rules) + (SELECT count(*) FROM public.plate_detections) INTO n;
  IF n <> 4 THEN RAISE EXCEPTION 'FALHA desfazer devolveu % de 4', n; END IF;
  RESET ROLE;

  RAISE NOTICE 'arquivar-regras-e-placas: OK';
END
$suite$;

ROLLBACK;
