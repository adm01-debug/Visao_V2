\set ON_ERROR_STOP on
-- Desfazer de 20261229160000_cofre_pgcrypto_no_search_path (E110, PR #912).
--
-- Aquela migration devolveu pgp_sym_encrypt/pgp_sym_decrypt a
-- `set_camera_credentials` e `get_camera_stream_url`. Desfazer devolve os
-- dois corpos anteriores, que chamavam a extensao sem qualificar e por isso
-- estouravam com search_path = public.
--
-- ATENCAO: o corpo anterior e defeituoso. Com ele, salvar credencial de
-- camera e abrir o video cifrado falham. So volte para comparar com o estado
-- de antes; em uso normal, desfazer aqui e regredir.
--
-- Corpos copiados de 20260722101516_03fe85ad-...sql, linhas 74 a 145, sem a
-- qualificacao `extensions.` que a #912 acrescentou e sem a guarda
-- `auth.uid() IS NULL` (as guardas estao hoje em producao, pela #912).
-- Antes de rodar, confira contra pg_get_functiondef no banco.
--
-- Consequencia imediata: o cofre de credenciais de camera para de funcionar.


CREATE OR REPLACE FUNCTION public.set_camera_credentials(
  _camera_id uuid, _url text, _key text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  ex record; owner uuid; cred_id uuid;
BEGIN
  IF _key IS NULL OR length(_key) < 16 THEN
    RAISE EXCEPTION 'invalid encryption key';
  END IF;
  SELECT user_id INTO owner FROM public.cameras WHERE id = _camera_id;
  IF owner IS NULL THEN RAISE EXCEPTION 'camera not found'; END IF;
  IF owner <> auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  SELECT * INTO ex FROM public.extract_url_credentials(_url);
  INSERT INTO public.camera_credentials
    (camera_id, user_id, username, encrypted_password, sanitized_url, key_fingerprint)
  VALUES (
    _camera_id, owner, ex.username,
    CASE WHEN ex.password IS NOT NULL THEN pgp_sym_encrypt(ex.password, _key) ELSE NULL END,
    ex.sanitized,
    encode(digest(_key, 'sha256'), 'hex')
  )
  ON CONFLICT (camera_id) DO UPDATE SET
    username = EXCLUDED.username,
    encrypted_password = EXCLUDED.encrypted_password,
    sanitized_url = EXCLUDED.sanitized_url,
    key_fingerprint = EXCLUDED.key_fingerprint,
    updated_at = now()
  RETURNING id INTO cred_id;
  -- Remove credenciais do stream_url em cameras (defesa em profundidade)
  UPDATE public.cameras SET stream_url = ex.sanitized WHERE id = _camera_id;
  RETURN cred_id;
END $$;

REVOKE ALL ON FUNCTION public.set_camera_credentials(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_camera_credentials(uuid, text, text) TO authenticated, service_role;

-- Reidrata URL com credenciais para uso interno (edge function/worker)
CREATE OR REPLACE FUNCTION public.get_camera_stream_url(_camera_id uuid, _key text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r record; pwd text; scheme text; rest text; hostpart text; userpart text;
BEGIN
  SELECT c.*, cr.username, cr.encrypted_password, cr.sanitized_url, cr.key_fingerprint
    INTO r
  FROM public.cameras c
  LEFT JOIN public.camera_credentials cr ON cr.camera_id = c.id
  WHERE c.id = _camera_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'camera not found'; END IF;
  IF r.user_id <> auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF r.encrypted_password IS NULL AND r.username IS NULL THEN
    RETURN COALESCE(r.sanitized_url, r.stream_url);
  END IF;
  IF r.key_fingerprint <> encode(digest(_key, 'sha256'), 'hex') THEN
    RAISE EXCEPTION 'key mismatch';
  END IF;
  pwd := CASE WHEN r.encrypted_password IS NOT NULL
              THEN pgp_sym_decrypt(r.encrypted_password, _key) ELSE NULL END;
  scheme := split_part(r.sanitized_url, '://', 1);
  rest   := substring(r.sanitized_url from position('://' in r.sanitized_url) + 3);
  userpart := COALESCE(r.username, '');
  IF pwd IS NOT NULL THEN userpart := userpart || ':' || pwd; END IF;
  RETURN scheme || '://' || userpart || '@' || rest;
END $$;

REVOKE ALL ON FUNCTION public.get_camera_stream_url(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_camera_stream_url(uuid, text) TO service_role;
--
-- Fim. Tocadas apenas as duas funcoes que a 20261229160000 substituiu:
-- set_camera_credentials(uuid, text, text) e get_camera_stream_url(uuid, text).
-- `audit_cameras_embedded_credentials` (linha 148 do original) nao e tocada.
