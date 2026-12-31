-- E142 / N-033 — autorizacao de LEITURA do stream (playback).
--
-- O `mediamtx.yml` endurecido exige usuario para assistir, mas nada conferia se
-- quem pede o video e dono da camera. Esta RPC fecha isso: recebe o caminho do
-- stream e o `sub` do JWT ja validado pela edge `ingest-auth` e devolve a
-- decisao. SECURITY DEFINER porque a edge roda como service_role e nao pode
-- depender da RLS de `cameras`.

-- ROLLBACK:
--   DROP FUNCTION IF EXISTS public.authorize_stream_read(text, uuid);

BEGIN;

CREATE OR REPLACE FUNCTION public.authorize_stream_read(
  _path  text,
  _sub   uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cam record;
BEGIN
  IF _path IS NULL OR btrim(_path) = '' THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'malformed_path');
  END IF;

  IF _sub IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'no_subject');
  END IF;

  -- O caminho no MediaMTX carrega o id da camera (UUID). Aceita caminho puro,
  -- prefixo "cameras/" ou "live/".
  SELECT c.id, c.user_id
    INTO cam
    FROM public.cameras c
   WHERE c.id::text = regexp_replace(
           btrim(_path),
           '^(?:(?:cameras|live)/)?([0-9a-f\-]{36})(?:/.*)?$',
           '\1'
         )
   LIMIT 1;

  IF cam IS NULL THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'unknown_camera');
  END IF;

  IF cam.user_id <> _sub THEN
    RETURN jsonb_build_object('allowed', false, 'reason', 'not_owner');
  END IF;

  RETURN jsonb_build_object(
    'allowed',   true,
    'camera_id', cam.id,
    'user_id',   cam.user_id,
    'path',      btrim(_path)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.authorize_stream_read(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorize_stream_read(text, uuid) TO service_role;

COMMIT;
