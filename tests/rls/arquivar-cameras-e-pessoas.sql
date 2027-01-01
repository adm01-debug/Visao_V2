-- Excluir arquiva: gravadores, câmeras e pessoas (20270101024000).
--
-- Prova: gravador leva as câmeras, câmera leva as zonas e as configurações saem das telas; pessoa leva os
-- rostos; nada é apagado em cascata; nada novo entra para o que está arquivado; desfazer devolve o
-- conjunto, o dono primeiro.
--
-- Roda em transação com ROLLBACK: não deixa usuário nem dado de teste.
BEGIN;

INSERT INTO auth.users (id, email) VALUES
  ('a8000000-0000-4000-8000-000000000001', 'arquivo-dona@example.invalid'),
  ('a8000000-0000-4000-8000-000000000002', 'arquivo-adm@example.invalid')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.user_roles (user_id, role)
VALUES ('a8000000-0000-4000-8000-000000000002', 'admin') ON CONFLICT DO NOTHING;
INSERT INTO public.nvrs (id, user_id, name, host, template_id) VALUES
  ('a8000000-0000-4000-8000-00000000000a', 'a8000000-0000-4000-8000-000000000001', 'Gravador',
   'gravador.invalid', 't');
INSERT INTO public.cameras (id, user_id, name, location, nvr_id, channel_number) VALUES
  ('a8000000-0000-4000-8000-00000000000c', 'a8000000-0000-4000-8000-000000000001', 'Doca', 'Galpão',
   'a8000000-0000-4000-8000-00000000000a', 1);
INSERT INTO public.timelapse_configs (user_id, camera_id) VALUES
  ('a8000000-0000-4000-8000-000000000001', 'a8000000-0000-4000-8000-00000000000c');
INSERT INTO public.zones (id, camera_id, user_id, name, geometry) VALUES
  ('a8000000-0000-4000-8000-00000000000d', 'a8000000-0000-4000-8000-00000000000c',
   'a8000000-0000-4000-8000-000000000001', 'Zona', '{"points":[]}'::jsonb);
INSERT INTO public.alerts (camera_id, camera_name, type, severity, message, user_id) VALUES
  ('a8000000-0000-4000-8000-00000000000c', 'Doca', 'security', 'low', 'antigo',
   'a8000000-0000-4000-8000-000000000001');
INSERT INTO public.registered_persons (id, user_id, name) VALUES
  ('a8000000-0000-4000-8000-00000000000e', 'a8000000-0000-4000-8000-000000000001', 'Pessoa'),
  ('a8000000-0000-4000-8000-00000000000f', 'a8000000-0000-4000-8000-000000000001', 'Fica');
INSERT INTO public.face_embeddings (person_id, user_id, model_version, embedding, embedding_dim) VALUES
  ('a8000000-0000-4000-8000-00000000000e', 'a8000000-0000-4000-8000-000000000001', 'm',
   (SELECT array_agg(0.1::real) FROM generate_series(1, 128)), 128),
  ('a8000000-0000-4000-8000-00000000000f', 'a8000000-0000-4000-8000-000000000001', 'm',
   (SELECT array_agg(0.1::real) FROM generate_series(1, 128)), 128);

DO $suite$
DECLARE
  dona constant uuid := 'a8000000-0000-4000-8000-000000000001';
  adm constant text := 'a8000000-0000-4000-8000-000000000002';
  n int;
  lote record;
  novo text;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', dona, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  DELETE FROM public.nvrs;
  DELETE FROM public.registered_persons WHERE name = 'Pessoa';
  -- A política restritiva esconde o arquivado de quem nao contorna RLS: com o RLS ligado a sessao do
  -- usuario nao enxerga nem a propria linha arquivada, entao a contagem e feita pelo administrador.
  RESET ROLE;
  SELECT (SELECT count(*) FROM public.nvrs WHERE archived_at IS NULL)
       + (SELECT count(*) FROM public.cameras WHERE archived_at IS NULL)
       + (SELECT count(*) FROM public.zones WHERE archived_at IS NULL)
       + 0 INTO n;
  IF n <> 0 THEN RAISE EXCEPTION 'FALHA sobrou do gravador nas telas: %', n; END IF;
  SELECT (SELECT count(*) FROM public.registered_persons WHERE archived_at IS NULL)
       + (SELECT count(*) FROM public.face_embeddings WHERE archived_at IS NULL) INTO n;
  IF n <> 2 THEN RAISE EXCEPTION 'FALHA pessoa e rosto à vista: % (esperado só os 2 de quem fica)', n; END IF;
  SET LOCAL ROLE authenticated;
  -- O alerta fica: perde o vinculo com a camera (a exclusao nao acontece mais, entao quem larga e o
  -- gatilho) e o nome continua gravado na propria linha.
  SELECT count(*) INTO n FROM public.alerts WHERE message = 'antigo' AND camera_id IS NULL;
  IF n <> 1 THEN RAISE EXCEPTION 'FALHA alerta antigo ficou preso a camera arquivada'; END IF;

  FOREACH novo IN ARRAY ARRAY[
    $q$INSERT INTO public.alerts (camera_id, camera_name, type, severity, message, user_id)
       VALUES ('a8000000-0000-4000-8000-00000000000c', 'Doca', 'security', 'low', 'novo',
               'a8000000-0000-4000-8000-000000000001')$q$,
    $q$INSERT INTO public.zones (camera_id, user_id, name, geometry)
       VALUES ('a8000000-0000-4000-8000-00000000000c', 'a8000000-0000-4000-8000-000000000001', 'Nova', '{"points":[]}'::jsonb)$q$,
    $q$INSERT INTO public.cameras (user_id, name, location, nvr_id)
       VALUES ('a8000000-0000-4000-8000-000000000001', 'Nova', 'x', 'a8000000-0000-4000-8000-00000000000a')$q$,
    $q$INSERT INTO public.face_embeddings (person_id, user_id, model_version, embedding, embedding_dim)
       VALUES ('a8000000-0000-4000-8000-00000000000e', 'a8000000-0000-4000-8000-000000000001', 'm',
               ARRAY[0.1]::real[], 1)$q$,
    $q$UPDATE public.face_embeddings SET person_id = 'a8000000-0000-4000-8000-00000000000e'$q$
  ] LOOP
    BEGIN
      EXECUTE novo;
      RAISE EXCEPTION 'FALHA entrou para o que está arquivado: %', novo;
    EXCEPTION WHEN foreign_key_violation THEN NULL;
    END;
  END LOOP;
  RESET ROLE;

  SELECT (SELECT count(*) FROM public.nvrs g WHERE g.user_id = dona AND g.archived_by = dona)
       + (SELECT count(*) FROM public.cameras c WHERE c.user_id = dona AND c.archived_by = dona)
       + (SELECT count(*) FROM public.zones z WHERE z.user_id = dona AND z.archived_by = dona)
       + (SELECT count(*) FROM public.registered_persons p WHERE p.user_id = dona AND p.archived_by = dona)
       + (SELECT count(*) FROM public.face_embeddings f WHERE f.user_id = dona AND f.archived_by = dona) INTO n;
  IF n <> 5 THEN RAISE EXCEPTION 'FALHA guardados com a marca: % de 5', n; END IF;

  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.listar_arquivados() WHERE dono = dona;
  IF n <> 3 THEN RAISE EXCEPTION 'FALHA lista do administrador: % itens (esperado zona, gravador e pessoa; a câmera foi com o gravador)', n; END IF;
  BEGIN
    PERFORM public.desarquivar('cameras', l.arquivado_em, dona)
       FROM public.listar_arquivados() l WHERE l.dono = dona AND l.tabela = 'nvrs';
    RAISE EXCEPTION 'FALHA câmera voltou antes do gravador';
  EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
  END;
  FOR lote IN SELECT * FROM public.listar_arquivados() WHERE dono = dona LOOP
    PERFORM public.desarquivar(lote.tabela, lote.arquivado_em, dona);
  END LOOP;
  RESET ROLE;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', dona, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;
  SELECT (SELECT count(*) FROM public.nvrs) + (SELECT count(*) FROM public.cameras)
       + (SELECT count(*) FROM public.zones) + (SELECT count(*) FROM public.timelapse_configs)
       + (SELECT count(*) FROM public.registered_persons) + (SELECT count(*) FROM public.face_embeddings) INTO n;
  IF n <> 8 THEN RAISE EXCEPTION 'FALHA desfazer devolveu % de 8', n; END IF;
  RESET ROLE;

  RAISE NOTICE 'arquivar-cameras-e-pessoas: OK';
END
$suite$;

ROLLBACK;
