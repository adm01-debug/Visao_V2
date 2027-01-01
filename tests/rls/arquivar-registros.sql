-- Excluir arquiva: alertas, histórico, reconhecimentos, zonas e eventos de zona (20261229170000).
--
-- Prova: a exclusão some da lista e guarda quem, quando e por quê; a zona leva os eventos; o motivo é
-- obrigatório em limpar_dados; só o administrador desfaz; desfazer devolve tudo.
--
-- Roda em transação com ROLLBACK: não deixa usuário nem dado de teste.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a7000000-0000-4000-8000-000000000001', 'arquivo-dona@example.invalid'),
  ('a7000000-0000-4000-8000-000000000002', 'arquivo-adm@example.invalid')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
VALUES ('a7000000-0000-4000-8000-000000000002', 'admin') ON CONFLICT DO NOTHING;
INSERT INTO public.cameras (id, user_id, name, location) VALUES
  ('a7000000-0000-4000-8000-00000000000c', 'a7000000-0000-4000-8000-000000000001', 'Doca', 'Galpão');
INSERT INTO public.zones (id, camera_id, user_id, name, geometry) VALUES
  ('a7000000-0000-4000-8000-00000000000d', 'a7000000-0000-4000-8000-00000000000c',
   'a7000000-0000-4000-8000-000000000001', 'Zona', '{"points":[]}'::jsonb);
INSERT INTO public.zone_events (zone_id, user_id, event_type)
SELECT 'a7000000-0000-4000-8000-00000000000d', 'a7000000-0000-4000-8000-000000000001', 'entry'
  FROM generate_series(1, 2);
INSERT INTO public.alerts (camera_name, type, severity, message, user_id)
SELECT 'Doca', 'security', 'low', 'm' || n, 'a7000000-0000-4000-8000-000000000001'
  FROM generate_series(1, 3) n;

DO $suite$
DECLARE
  dona constant uuid := 'a7000000-0000-4000-8000-000000000001';
  adm constant text := 'a7000000-0000-4000-8000-000000000002';
  n int;
  lote record;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', dona, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  DELETE FROM public.alerts WHERE message = 'm1';
  SELECT count(*) INTO n FROM public.alerts;
  IF n <> 2 THEN RAISE EXCEPTION 'FALHA alerta excluído continua na lista: % (esperado 2)', n; END IF;

  DELETE FROM public.zones;
  SELECT (SELECT count(*) FROM public.zones) + (SELECT count(*) FROM public.zone_events) INTO n;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHA zona ou evento continua na lista: %', n; END IF;

  BEGIN
    PERFORM public.limpar_dados('alerts', ' ');
    RAISE EXCEPTION 'FALHA limpar_dados aceitou motivo vazio';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  n := public.limpar_dados('alerts', 'fim do teste');
  IF n <> 2 THEN RAISE EXCEPTION 'FALHA limpar_dados arquivou % (esperado 2)', n; END IF;

  BEGIN
    PERFORM public.listar_arquivados();
    RAISE EXCEPTION 'FALHA quem não é administrador listou os arquivados';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  SELECT count(*) INTO n FROM public.alerts
   WHERE user_id = dona AND archived_at IS NOT NULL AND archived_by = dona AND archived_reason IS NOT NULL;
  IF n <> 3 THEN RAISE EXCEPTION 'FALHA marca de quem, quando e por quê: % de 3 alertas', n; END IF;
  SELECT count(*) INTO n FROM public.zone_events WHERE user_id = dona AND archived_at IS NOT NULL;
  IF n <> 2 THEN RAISE EXCEPTION 'FALHA eventos da zona guardados: % de 2', n; END IF;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  FOR lote IN SELECT * FROM public.listar_arquivados() WHERE dono = dona LOOP
    PERFORM public.desarquivar(lote.tabela, lote.arquivado_em, dona);
  END LOOP;
  RESET ROLE;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', dona, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT (SELECT count(*) FROM public.alerts) + (SELECT count(*) FROM public.zones)
       + (SELECT count(*) FROM public.zone_events) INTO n;
  IF n <> 6 THEN RAISE EXCEPTION 'FALHA desfazer devolveu % de 6', n; END IF;
  RESET ROLE;

  RAISE NOTICE 'arquivar-registros: OK';
END
$suite$;

ROLLBACK;
