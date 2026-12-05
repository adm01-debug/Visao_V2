-- N-017: senha PTZ deixa de ser gravada em texto puro
--
-- `AddCameraDialog` salvava `values.ptzConfig.password` direto em
-- `camera_ptz_config.password_encrypted` -- o nome prometia cifra, o conteudo
-- era texto puro. Tres workers leem essa coluna e a usam em Basic/WSSE auth
-- (camera-ptz-control, camera-io-control, onvif-event-puller), entao qualquer
-- SELECT na tabela entregava a senha da camera.
--
-- Este par de funcoes aplica o mesmo envelope que `camera_credentials` ja usa:
-- DEK aleatorio de 32 bytes cifra a senha (pgp_sym_encrypt) e o DEK e
-- embrulhado com a KEK (`wrap_dek`, identica a `set_camera_credentials_v2`).
-- A KEK continua fora do banco (`CAMERA_VAULT_KEK_V1` no ambiente das edges).
--
-- Escrita e leitura sao SECURITY DEFINER e checam o dono porque a RLS de
-- `camera_ptz_config` nao vale dentro de funcao definer.

BEGIN;

CREATE OR REPLACE FUNCTION public.set_ptz_password(
  p_camera_id uuid,
  p_password text,
  p_kek text,
  p_kek_version smallint DEFAULT 1
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_owner uuid;
  v_dek bytea;
BEGIN
  IF p_kek IS NULL OR length(p_kek) < 16 THEN
    RAISE EXCEPTION 'kek_too_short';
  END IF;

  SELECT user_id INTO v_owner FROM public.cameras WHERE id = p_camera_id;
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'camera_not_found';
  END IF;
  IF v_owner <> auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  IF p_password IS NULL OR p_password = '' THEN
    UPDATE public.camera_ptz_config
       SET password_encrypted = NULL, updated_at = now()
     WHERE camera_id = p_camera_id;
    RETURN;
  END IF;

  v_dek := gen_random_bytes(32);

  -- Camera criada por caminho que nao insere camera_ptz_config (wizard,
  -- import, API): cria a linha minima para a senha ter onde morar. Usa o
  -- host da stream_url como endpoint e onvif como protocolo padrao.
  INSERT INTO public.camera_ptz_config (camera_id, user_id, protocol, endpoint)
  SELECT p_camera_id, v_owner, 'onvif',
         coalesce((
           SELECT nullif(regexp_replace(
                    regexp_replace(c.stream_url, '^[a-zA-Z][a-zA-Z0-9+.-]*://', ''),
                    '^(.*@)?([^/:?#]+).*$', '\\2'), '')
             FROM public.cameras c
            WHERE c.id = p_camera_id AND c.stream_url IS NOT NULL
         ), 'camera')
  ON CONFLICT (camera_id) DO NOTHING;

  UPDATE public.camera_ptz_config
     SET password_encrypted = encode(public.wrap_dek(v_dek, p_kek), 'base64') || ':' ||
                              encode(pgp_sym_encrypt(p_password, encode(v_dek, 'hex')), 'base64'),
         updated_at = now()
   WHERE camera_id = p_camera_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ptz_config_not_found';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_ptz_password(p_camera_id uuid, p_kek text)
RETURNS text
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_owner uuid;
  v_dek bytea;
  v_raw text;
  v_sep int;
BEGIN
  SELECT user_id INTO v_owner FROM public.cameras WHERE id = p_camera_id;
  IF v_owner IS NULL THEN
    RETURN NULL;
  END IF;
  IF auth.uid() IS NOT NULL
     AND v_owner <> auth.uid()
     AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  SELECT password_encrypted INTO v_raw
    FROM public.camera_ptz_config WHERE camera_id = p_camera_id;
  IF v_raw IS NULL THEN
    RETURN NULL;
  END IF;

  v_sep := position(':' in v_raw);
  IF v_sep = 0 THEN
    RAISE EXCEPTION 'ptz_password_plaintext_legacy';
  END IF;

  v_dek := public.unwrap_dek(decode(substr(v_raw, 1, v_sep - 1), 'base64'), p_kek);
  RETURN pgp_sym_decrypt(decode(substr(v_raw, v_sep + 1), 'base64'), encode(v_dek, 'hex'));
END;
$$;

REVOKE ALL ON FUNCTION public.set_ptz_password(uuid, text, text, smallint) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_ptz_password(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_ptz_password(uuid, text, text, smallint) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_ptz_password(uuid, text) TO authenticated, service_role;

COMMENT ON COLUMN public.camera_ptz_config.password_encrypted IS
  'Envelope "<dek_wrapped text>:<pgp_sym_encrypt base64>"; use set_ptz_password/get_ptz_password. N-017';

COMMIT;

-- ROLLBACK:
-- As funcoes saem; o front e as edges voltam ao fluxo antigo no revert do PR.
-- DROP FUNCTION IF EXISTS public.get_ptz_password(uuid, text);
-- DROP FUNCTION IF EXISTS public.set_ptz_password(uuid, text, text, smallint);
-- COMMENT ON COLUMN public.camera_ptz_config.password_encrypted IS NULL;
-- O conteudo ja gravado em password_encrypted nao pode ser decifrado sem a
-- funcao: faca o dump da coluna antes de rodar o DROP.
