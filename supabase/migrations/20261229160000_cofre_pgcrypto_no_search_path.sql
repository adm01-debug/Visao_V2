-- E110: o cofre de credenciais de camera nunca funcionou em producao.
--
-- `set_camera_credentials` e `get_camera_stream_url` chamam pgp_sym_encrypt
-- / pgp_sym_decrypt / digest, que vivem no schema `extensions`, mas as duas
-- declaravam `SET search_path = public`. Resultado: as funcoes levantavam
-- `function pgp_sym_encrypt(text, text) does not exist` em tempo de
-- execucao. Como nenhuma camera de producao tinha credencial salva, o
-- caminho nunca foi exercitado e a falha nao apareceu.
--
-- `set_camera_credentials_v2` / `get_camera_stream_url_v2` ja declaram
-- `public, extensions` — este migration alinha as versoes v1.

-- Como reverter (o estado anterior das funcoes v1 esta em
-- 20260722101516_...sql; elas declaravam `SET search_path = public` e
-- por isso nunca funcionaram em producao):
-- ROLLBACK:
--   CREATE OR REPLACE FUNCTION public.set_camera_credentials(...)
--     ... LANGUAGE plpgsql SECURITY DEFINER SET search_path = public ...;
--   CREATE OR REPLACE FUNCTION public.get_camera_stream_url(...)
--     ... LANGUAGE plpgsql SECURITY DEFINER SET search_path = public ...;
--   (corpo integral nas versoes anteriores do arquivo no git)

BEGIN;

CREATE OR REPLACE FUNCTION public.set_camera_credentials(
  _camera_id uuid, _url text, _key text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $fn$
DECLARE
  ex record; owner uuid; cred_id uuid;
BEGIN
  IF _key IS NULL OR length(_key) < 16 THEN
    RAISE EXCEPTION 'invalid encryption key';
  END IF;
  -- Sessão sem usuário identificado (token vencido/malformado) tem auth.uid()
  -- nulo, e aí `owner <> NULL` é NULL: a guarda inteira cai e a função passaria.
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;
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
  UPDATE public.cameras SET stream_url = ex.sanitized WHERE id = _camera_id;
  RETURN cred_id;
END $fn$;

REVOKE ALL ON FUNCTION public.set_camera_credentials(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_camera_credentials(uuid, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_camera_stream_url(_camera_id uuid, _key text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions
AS $fn$
DECLARE
  r record; pwd text; scheme text; rest text; hostpart text; userpart text;
BEGIN
  SELECT c.*, cr.username, cr.encrypted_password, cr.sanitized_url, cr.key_fingerprint
    INTO r
  FROM public.cameras c
  LEFT JOIN public.camera_credentials cr ON cr.camera_id = c.id
  WHERE c.id = _camera_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'camera not found'; END IF;
  -- Mesmo furo do outro lado: sem usuário na sessão, `r.user_id <> NULL` é NULL.
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'forbidden'; END IF;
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
END $fn$;

REVOKE ALL ON FUNCTION public.get_camera_stream_url(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_camera_stream_url(uuid, text) TO authenticated, service_role;

COMMIT;
