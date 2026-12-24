-- N-015: o browser nao precisa da URL do cofre para testar alcance da camera.
-- camera_host devolve apenas o host, nunca usuario/senha/path da stream_url.
BEGIN;

CREATE OR REPLACE FUNCTION public.camera_host(_camera_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $$
  -- A RLS de cameras ja limita as linhas ao dono da camera.
  SELECT NULLIF(
    regexp_replace(
      regexp_replace(c.stream_url, '^[a-zA-Z][a-zA-Z0-9+.-]*://', ''),
      '^(.*@)?([^/:?#]+).*$',
      '\2'
    ),
    ''
  )
  FROM public.cameras c
  WHERE c.id = _camera_id AND c.stream_url IS NOT NULL;
$$;

COMMENT ON FUNCTION public.camera_host(uuid) IS
  'Host da camera para sondagem de rede no browser. Nunca devolve credencial nem path.';

GRANT EXECUTE ON FUNCTION public.camera_host(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.camera_host(uuid) FROM anon;

COMMIT;

-- ROLLBACK:
-- BEGIN;
-- REVOKE EXECUTE ON FUNCTION public.camera_host(uuid) FROM authenticated;
-- DROP FUNCTION IF EXISTS public.camera_host(uuid);
-- COMMIT;