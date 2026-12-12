-- =============================================================================
-- N-182 - Autenticacao por API Key para integradores
-- =============================================================================
-- A API publica v1 so aceitava JWT de usuario (`authenticate()` em
-- `supabase/functions/public-api/index.ts:162-183`, `auth.getClaims`), e
-- `information_schema.tables` em producao (2026-12-12) nao tem nenhuma tabela
-- `api_key*`. Um integrador (ERP, controlador de acesso, BI) precisaria da
-- senha de uma pessoa para chamar a API — e a senha dele expira, troca e nao
-- tem auditoria por integracao.
--
-- Aqui nasce a credencial de integracao:
--   * `api_keys` guarda so o SHA-256 da chave (como `docs/SECURITY.md:42`
--     declara) e os 12 primeiros caracteres, para o dono reconhecer a linha na
--     tela sem poder reconstruir a chave;
--   * `criar_api_key` e a unica funcao que ve a chave em claro, e devolve uma
--     unica vez — o valor nunca mais e recuperavel;
--   * `validar_api_key` e a porta do servidor (service_role apenas) e marca
--     `last_used_at`;
--   * a chave expira (`expires_at`) e e revogavel (`revoked_at`) sem apagar a
--     linha, para a trilha sobreviver a revogacao.
--
-- A chave NAO tem escopo fino: ela vale com as permissoes do dono, igual a um
-- token pessoal. Prometer escopo que nao e aplicado em cada rota seria pior que
-- nao ter escopo. Revogar e expirar sao os dois cortes reais.
--
-- ROLLBACK: DROP FUNCTION public.api_key_selftest(); DROP FUNCTION
-- public.validar_api_key(text); DROP FUNCTION public.revogar_api_key(uuid);
-- DROP FUNCTION public.criar_api_key(text, timestamptz); DROP TABLE
-- public.api_keys;

BEGIN;

CREATE TABLE IF NOT EXISTS public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  key_hash text NOT NULL,
  key_prefix text NOT NULL,
  last_used_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT api_keys_nome_valido CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  CONSTRAINT api_keys_hash_sha256 CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT api_keys_prefixo_valido CHECK (key_prefix ~ '^vsk_[0-9a-f]{8}$'),
  CONSTRAINT api_keys_hash_unico UNIQUE (key_hash),
  CONSTRAINT api_keys_expiracao_futura CHECK (expires_at IS NULL OR expires_at > created_at)
);

CREATE INDEX IF NOT EXISTS api_keys_user_idx ON public.api_keys (user_id);
CREATE INDEX IF NOT EXISTS api_keys_ativas_idx
  ON public.api_keys (user_id) WHERE revoked_at IS NULL;

COMMENT ON TABLE public.api_keys IS
  'N-182: credenciais de integracao da API v1. Guarda apenas SHA-256 da chave.';
COMMENT ON COLUMN public.api_keys.key_prefix IS
  'Primeiros 12 caracteres da chave, para o dono identificar a linha.';

-- `key_hash` fora do GRANT de proposito: `select *` do cliente falha em vez de
-- vazar o hash por descuido (mesmo criterio de camera_credentials).
-- O REVOKE vem antes porque o projeto tem `ALTER DEFAULT PRIVILEGES`
-- concedendo `arwd` a `authenticated` em toda tabela nova de `public`
-- (medido em `pg_default_acl`, 2026-12-12): sem ele, o GRANT por coluna nao
-- esconderia nada.
REVOKE ALL ON public.api_keys FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, user_id, name, key_prefix, last_used_at, expires_at, revoked_at, created_at, updated_at)
  ON public.api_keys TO authenticated;
-- DELETE fica com o dono (remover da lista uma chave ja revogada). INSERT e
-- UPDATE nao: quem escreve e `criar_api_key`/`revogar_api_key`.
GRANT DELETE ON public.api_keys TO authenticated;
GRANT ALL ON public.api_keys TO service_role;

ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "api_keys owner select" ON public.api_keys;
CREATE POLICY "api_keys owner select"
  ON public.api_keys FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "api_keys owner insert" ON public.api_keys;
DROP POLICY IF EXISTS "api_keys owner update" ON public.api_keys;
DROP POLICY IF EXISTS "api_keys owner delete" ON public.api_keys;
CREATE POLICY "api_keys owner delete"
  ON public.api_keys FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

DROP TRIGGER IF EXISTS trg_api_keys_updated_at ON public.api_keys;
CREATE TRIGGER trg_api_keys_updated_at
  BEFORE UPDATE ON public.api_keys
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Emissao: a chave em claro sai daqui uma unica vez e nao fica guardada.
CREATE OR REPLACE FUNCTION public.criar_api_key(
  _nome text,
  _expira_em timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_dono uuid := auth.uid();
  v_bruto text;
  v_hash text;
  v_ativas integer;
  v_id uuid;
  v_criada timestamptz;
BEGIN
  IF v_dono IS NULL THEN
    RAISE EXCEPTION 'sem sessao' USING ERRCODE = '28000';
  END IF;
  IF _nome IS NULL OR char_length(btrim(_nome)) < 1 OR char_length(btrim(_nome)) > 60 THEN
    RAISE EXCEPTION 'nome da chave precisa ter entre 1 e 60 caracteres'
      USING ERRCODE = '22023';
  END IF;
  IF _expira_em IS NOT NULL AND _expira_em <= now() THEN
    RAISE EXCEPTION 'a expiracao precisa ser no futuro' USING ERRCODE = '22023';
  END IF;

  SELECT count(*) INTO v_ativas
  FROM public.api_keys
  WHERE user_id = v_dono AND revoked_at IS NULL;
  IF v_ativas >= 10 THEN
    RAISE EXCEPTION 'limite de 10 chaves ativas por usuario' USING ERRCODE = '22023';
  END IF;

  -- 24 bytes de entropia: 192 bits, acima do que a RFC 4122 pede para segredo.
  v_bruto := 'vsk_' || encode(gen_random_bytes(24), 'hex');
  v_hash := encode(digest(v_bruto, 'sha256'), 'hex');

  INSERT INTO public.api_keys (user_id, name, key_hash, key_prefix, expires_at)
  VALUES (v_dono, btrim(_nome), v_hash, substring(v_bruto from 1 for 12), _expira_em)
  RETURNING id, created_at INTO v_id, v_criada;

  RETURN jsonb_build_object(
    'id', v_id,
    'key', v_bruto,
    'key_prefix', substring(v_bruto from 1 for 12),
    'name', btrim(_nome),
    'expires_at', _expira_em,
    'created_at', v_criada
  );
END $function$;

-- Revogacao: nao apaga a linha (a trilha fica), so carimba revoked_at.
CREATE OR REPLACE FUNCTION public.revogar_api_key(_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_dono uuid := auth.uid();
  v_linhas integer;
BEGIN
  IF v_dono IS NULL THEN
    RAISE EXCEPTION 'sem sessao' USING ERRCODE = '28000';
  END IF;
  UPDATE public.api_keys
     SET revoked_at = now()
   WHERE id = _id AND user_id = v_dono AND revoked_at IS NULL;
  GET DIAGNOSTICS v_linhas = ROW_COUNT;
  RETURN v_linhas > 0;
END $function$;

-- Porta do servidor. Devolve NULL para chave invalida/revogada/expirada — nunca
-- levanta excecao, porque quem chama e uma edge que precisa responder 401.
CREATE OR REPLACE FUNCTION public.validar_api_key(_chave text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_hash text;
  v_row public.api_keys;
BEGIN
  IF _chave IS NULL OR char_length(_chave) < 12 OR char_length(_chave) > 200 THEN
    RETURN NULL;
  END IF;
  v_hash := encode(digest(_chave, 'sha256'), 'hex');

  SELECT * INTO v_row
  FROM public.api_keys
  WHERE key_hash = v_hash
  LIMIT 1;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF v_row.revoked_at IS NOT NULL THEN RETURN NULL; END IF;
  IF v_row.expires_at IS NOT NULL AND v_row.expires_at <= now() THEN RETURN NULL; END IF;

  UPDATE public.api_keys SET last_used_at = now() WHERE id = v_row.id;

  RETURN jsonb_build_object(
    'key_id', v_row.id,
    'user_id', v_row.user_id,
    'name', v_row.name
  );
END $function$;

REVOKE ALL ON FUNCTION public.criar_api_key(text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.criar_api_key(text, timestamptz) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.revogar_api_key(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revogar_api_key(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.validar_api_key(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validar_api_key(text) TO service_role;

-- Autoteste: 16 afirmacoes. Rodar dentro de transacao revertida.
CREATE OR REPLACE FUNCTION public.api_key_selftest()
RETURNS TABLE (afirmacao text, ok boolean, detalhe text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  -- `api_keys.user_id` tem FK para `auth.users`, entao o autoteste precisa de
  -- usuarios reais (mesmo criterio do autoteste de heatmap).
  v_dono uuid;
  v_outro uuid;
  v_emitida jsonb;
  v_emitida2 jsonb;
  v_chave text;
  v_val jsonb;
  v_ok boolean;
  v_n integer;
  v_ultimo timestamptz;
BEGIN
  SELECT id INTO v_dono FROM auth.users ORDER BY created_at LIMIT 1;
  SELECT id INTO v_outro FROM auth.users WHERE id <> v_dono ORDER BY created_at LIMIT 1;
  IF v_dono IS NULL OR v_outro IS NULL THEN
    RETURN QUERY SELECT 'autoteste precisa de 2 usuarios', false, 'auth.users insuficiente';
    RETURN;
  END IF;

  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_dono::text, 'role', 'authenticated')::text,
    true
  );

  -- 1) emite e devolve a chave uma vez
  BEGIN
    v_emitida := public.criar_api_key('ERP financeiro');
    RETURN QUERY SELECT 'emissao devolve a chave em claro',
      v_emitida ? 'key' AND v_emitida->>'key' LIKE 'vsk_%', COALESCE(v_emitida->>'key_prefix', '');
  EXCEPTION WHEN OTHERS THEN
    RETURN QUERY SELECT 'emissao devolve a chave em claro', false, SQLERRM;
  END;

  -- 2) formato da chave: vsk_ + 48 hex
  v_chave := COALESCE(v_emitida->>'key', '');
  RETURN QUERY SELECT 'chave tem vsk_ + 48 hex',
    v_chave ~ '^vsk_[0-9a-f]{48}$', v_chave;

  -- 3) a tabela guarda o hash, nunca a chave
  SELECT count(*) INTO v_n FROM public.api_keys WHERE key_hash = v_chave;
  RETURN QUERY SELECT 'a chave em claro nao esta na tabela', v_n = 0, 'linhas=' || v_n;

  -- 4) o hash e exatamente o sha-256 da chave
  SELECT count(*) INTO v_n
  FROM public.api_keys
  WHERE key_hash = encode(digest(v_chave, 'sha256'), 'hex');
  RETURN QUERY SELECT 'o hash guardado e o sha-256 da chave', v_n = 1, 'linhas=' || v_n;

  -- 5) o prefixo e reutilizavel para identificar a linha
  SELECT count(*) INTO v_n
  FROM public.api_keys
  WHERE key_prefix = substring(v_chave from 1 for 12)
    AND id = (v_emitida->>'id')::uuid;
  RETURN QUERY SELECT 'o prefixo identifica a linha', v_n = 1, 'linhas=' || v_n;

  -- 6) duas emissoes nunca repetem a chave
  v_emitida2 := public.criar_api_key('BI');
  RETURN QUERY SELECT 'duas chaves nunca sao iguais',
    v_emitida2->>'key' <> v_chave, '';

  -- 7) nome vazio e recusado
  BEGIN
    PERFORM public.criar_api_key('   ');
    RETURN QUERY SELECT 'nome vazio recusado', false, 'aceitou nome vazio';
  EXCEPTION WHEN OTHERS THEN
    RETURN QUERY SELECT 'nome vazio recusado', true, SQLERRM;
  END;

  -- 8) expiracao no passado e recusada
  BEGIN
    PERFORM public.criar_api_key('passado', now() - interval '1 day');
    RETURN QUERY SELECT 'expiracao no passado recusada', false, 'aceitou data passada';
  EXCEPTION WHEN OTHERS THEN
    RETURN QUERY SELECT 'expiracao no passado recusada', true, SQLERRM;
  END;

  -- 9) validar devolve o dono certo
  v_val := public.validar_api_key(v_chave);
  RETURN QUERY SELECT 'validar devolve o dono',
    (v_val->>'user_id')::uuid = v_dono, COALESCE(v_val->>'user_id', 'null');

  -- 10) validar marca o uso
  SELECT last_used_at INTO v_ultimo FROM public.api_keys WHERE id = (v_emitida->>'id')::uuid;
  RETURN QUERY SELECT 'validar marca last_used_at', v_ultimo IS NOT NULL, '';

  -- 11) chave inexistente devolve null (sem excecao)
  BEGIN
    RETURN QUERY SELECT 'chave invalida devolve null',
      public.validar_api_key('vsk_' || repeat('0', 48)) IS NULL, '';
  EXCEPTION WHEN OTHERS THEN
    RETURN QUERY SELECT 'chave invalida devolve null', false, SQLERRM;
  END;

  -- 12) revogada deixa de valer
  PERFORM public.revogar_api_key((v_emitida->>'id')::uuid);
  RETURN QUERY SELECT 'chave revogada deixa de valer',
    public.validar_api_key(v_chave) IS NULL, '';

  -- 13) revogar de novo devolve false (nao revoga duas vezes)
  RETURN QUERY SELECT 'revogar duas vezes devolve false',
    public.revogar_api_key((v_emitida->>'id')::uuid) = false, '';

  -- 14) outro usuario nao revoga a minha chave
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_outro::text, 'role', 'authenticated')::text,
    true
  );
  v_ok := public.revogar_api_key((v_emitida2->>'id')::uuid);
  PERFORM set_config(
    'request.jwt.claims',
    json_build_object('sub', v_dono::text, 'role', 'authenticated')::text,
    true
  );
  RETURN QUERY SELECT 'outro usuario nao revoga a minha chave', v_ok = false, '';

  -- 15) chave expirada deixa de valer (insercao direta com data passada)
  INSERT INTO public.api_keys (user_id, name, key_hash, key_prefix, expires_at, created_at)
  VALUES (v_dono, 'expirada',
          encode(digest('vsk_' || repeat('a', 48), 'sha256'), 'hex'),
          'vsk_' || repeat('a', 8),
          now() - interval '1 hour', now() - interval '2 hours');
  RETURN QUERY SELECT 'chave expirada deixa de valer',
    public.validar_api_key('vsk_' || repeat('a', 48)) IS NULL, '';

  -- 16) o GRANT por coluna esconde key_hash de quem esta logado
  --     (SET ROLE nao roda dentro de SECURITY DEFINER; o teste de comportamento
  --      com role real vive em scripts/check-api-keys.mjs)
  RETURN QUERY SELECT 'authenticated nao tem SELECT em key_hash',
    has_column_privilege('authenticated', 'public.api_keys', 'key_hash', 'SELECT') = false
    AND has_column_privilege('authenticated', 'public.api_keys', 'name', 'SELECT') = true,
    '';

  -- 17) anon nao executa validar_api_key
  SELECT count(*) INTO v_n
  FROM pg_proc p
  WHERE p.oid = to_regprocedure('public.validar_api_key(text)')
    AND has_function_privilege('anon', p.oid, 'EXECUTE');
  RETURN QUERY SELECT 'anon nao valida chave', v_n = 0, '';
END $function$;

REVOKE ALL ON FUNCTION public.api_key_selftest() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.api_key_selftest() TO service_role;

COMMIT;
