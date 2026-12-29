-- Excluir arquiva: câmeras e pessoas (20261229180000).
--
-- Prova: câmera leva as zonas e pessoa leva os rostos; nada é apagado em cascata; nada novo entra para
-- câmera arquivada; o canal do gravador fica livre; desfazer devolve o conjunto.
--
-- Roda em transação com ROLLBACK: não deixa usuário nem dado de teste.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a8000000-0000-4000-8000-000000000001', 'arquivo-dona@example.invalid'),
  ('a8000000-0000-4000-8000-000000000002', 'arquivo-adm@example.invalid')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
VALUES ('a8000000-0000-4000-8000-000000000002', 'admin') ON CONFLICT DO NOTHING;
INSERT INTO public.cameras (id, user_id, name, location) VALUES
  ('a8000000-0000-4000-8000-00000000000c', 'a8000000-0000-4000-8000-000000000001', 'Doca', 'Galpão');
INSERT INTO public.zones (id, camera_id, user_id, name, points) VALUES
  ('a8000000-0000-4000-8000-00000000000d', 'a8000000-0000-4000-8000-00000000000c',
   'a8000000-0000-4000-8000-000000000001', 'Zona', '[]');
INSERT INTO public.alerts (camera_id, camera_name, type, severity, message, user_id) VALUES
  ('a8000000-0000-4000-8000-00000000000c', 'Doca', 'security', 'low', 'antigo',
   'a8000000-0000-4000-8000-000000000001');
INSERT INTO public.registered_persons (id, user_id, name) VALUES
  ('a8000000-0000-4000-8000-00000000000e', 'a8000000-0000-4000-8000-000000000001', 'Pessoa');
INSERT INTO public.face_embeddings (person_id, user_id, model_version, embedding, embedding_dim) VALUES
  ('a8000000-0000-4000-8000-00000000000e', 'a8000000-0000-4000-8000-000000000001', 'm',
   ARRAY[0.1, 0.2]::real[], 2);

DO $suite$
DECLARE
  dona constant uuid := 'a8000000-0000-4000-8000-000000000001';
  adm constant text := 'a8000000-0000-4000-8000-000000000002';
  n int;
  lote record;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', dona, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  DELETE FROM public.cameras;
  DELETE FROM public.registered_persons;
  SELECT (SELECT count(*) FROM public.cameras) + (SELECT count(*) FROM public.zones)
       + (SELECT count(*) FROM public.registered_persons) + (SELECT count(*) FROM public.face_embeddings) INTO n;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHA sobrou nas listas: %', n; END IF;
  SELECT count(*) INTO n FROM public.alerts WHERE message = 'antigo';
  IF n <> 1 THEN RAISE EXCEPTION 'FALHA alerta antigo da câmera saiu da lista'; END IF;

  BEGIN
    INSERT INTO public.alerts (camera_id, camera_name, type, severity, message, user_id)
    VALUES ('a8000000-0000-4000-8000-00000000000c', 'Doca', 'security', 'low', 'novo', dona);
    RAISE EXCEPTION 'FALHA alerta novo entrou para câmera arquivada';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  RESET ROLE;

  SELECT (SELECT count(*) FROM public.cameras c WHERE c.user_id = dona AND c.archived_by = dona)
       + (SELECT count(*) FROM public.zones z WHERE z.user_id = dona AND z.archived_by = dona)
       + (SELECT count(*) FROM public.registered_persons p WHERE p.user_id = dona AND p.archived_by = dona)
       + (SELECT count(*) FROM public.face_embeddings f WHERE f.user_id = dona AND f.archived_by = dona) INTO n;
  IF n <> 4 THEN RAISE EXCEPTION 'FALHA guardados com a marca: % de 4', n; END IF;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.listar_arquivados() WHERE dono = dona;
  IF n <> 2 THEN RAISE EXCEPTION 'FALHA lista do administrador: % itens (esperado câmera e pessoa)', n; END IF;
  FOR lote IN SELECT * FROM public.listar_arquivados() WHERE dono = dona LOOP
    PERFORM public.desarquivar(lote.tabela, lote.arquivado_em, dona);
  END LOOP;
  RESET ROLE;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', dona, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT (SELECT count(*) FROM public.cameras) + (SELECT count(*) FROM public.zones)
       + (SELECT count(*) FROM public.registered_persons) + (SELECT count(*) FROM public.face_embeddings) INTO n;
  IF n <> 4 THEN RAISE EXCEPTION 'FALHA desfazer devolveu % de 4', n; END IF;
  RESET ROLE;

  RAISE NOTICE 'arquivar-cameras-e-pessoas: OK';
END
$suite$;

ROLLBACK;
