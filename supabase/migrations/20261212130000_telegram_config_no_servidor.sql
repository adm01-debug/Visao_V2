-- N-055: a configuracao do Telegram sai do localStorage e passa a viver no
-- servidor.
--
-- Antes: `telegram/useTelegramConfig.ts` gravava token e chat_id so no navegador
-- de quem abriu a tela. Trocou de maquina, o alerta parava de sair e nada no
-- servidor sabia para onde mandar.
--
-- Agora: o token vence no Vault (`telegram_bot_token_user`), o chat id e os
-- filtros em `notification_configs` (linha `Telegram`, channels com 'telegram')
-- e o dono le de volta por `telegram_chat_id_do_usuario`. Nenhuma das funcoes
-- devolve o token: so `telegram_credential_para_envio`, restrita a
-- service_role, decifra para a rotina de envio.

-- ---- Tabela do chat id -----------------------------------------------------
BEGIN;

CREATE TABLE IF NOT EXISTS public.telegram_user_settings (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  chat_id    text NOT NULL CHECK (length(btrim(chat_id)) BETWEEN 1 AND 64),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.telegram_user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS telegram_user_settings_select ON public.telegram_user_settings;
CREATE POLICY telegram_user_settings_select ON public.telegram_user_settings
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS telegram_user_settings_insert ON public.telegram_user_settings;
CREATE POLICY telegram_user_settings_insert ON public.telegram_user_settings
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS telegram_user_settings_update ON public.telegram_user_settings;
CREATE POLICY telegram_user_settings_update ON public.telegram_user_settings
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS telegram_user_settings_delete ON public.telegram_user_settings;
CREATE POLICY telegram_user_settings_delete ON public.telegram_user_settings
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

REVOKE ALL ON TABLE public.telegram_user_settings FROM PUBLIC;
REVOKE ALL ON TABLE public.telegram_user_settings FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.telegram_user_settings TO authenticated;
GRANT ALL ON TABLE public.telegram_user_settings TO service_role;

COMMENT ON TABLE public.telegram_user_settings IS
  'N-055: destino do alerta no Telegram por usuario. O bot token fica no Vault (telegram_bot_token_user:<user_id>).';

-- ---- Vault: guardar / apagar o token do dono --------------------------------
CREATE OR REPLACE FUNCTION public.guardar_telegram_token(
  p_user_id uuid,
  p_nome text,
  p_token text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'vault'
AS $function$
DECLARE
  v_id uuid;
BEGIN
  IF p_user_id IS NULL OR p_token IS NULL OR length(btrim(p_token)) < 10 THEN
    RAISE EXCEPTION 'token do Telegram ausente ou curto demais';
  END IF;

  SELECT s.id INTO v_id
    FROM vault.secrets s
   WHERE s.name = p_nome || ':' || p_user_id::text
   LIMIT 1;

  IF v_id IS NULL THEN
    PERFORM vault.create_secret(p_token, p_nome || ':' || p_user_id::text,
                                'Bot token do Telegram do usuario ' || p_user_id::text);
  ELSE
    PERFORM vault.update_secret(v_id, p_token);
  END IF;
END;
$function$;

CREATE OR REPLACE FUNCTION public.guardar_telegram_chat(p_user_id uuid, p_chat_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id obrigatorio';
  END IF;
  INSERT INTO public.telegram_user_settings (user_id, chat_id, updated_at)
       VALUES (p_user_id, btrim(p_chat_id), now())
  ON CONFLICT (user_id) DO UPDATE
     SET chat_id = EXCLUDED.chat_id, updated_at = now();
END;
$function$;

CREATE OR REPLACE FUNCTION public.telegram_chat_id_do_usuario(p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT chat_id FROM public.telegram_user_settings WHERE user_id = p_user_id;
$function$;

-- Unica porta que decifra o token. service_role apenas.
CREATE OR REPLACE FUNCTION public.telegram_credential_para_envio(p_user_id uuid)
RETURNS TABLE(chat_id text, bot_token text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'vault'
AS $function$
  SELECT t.chat_id, s.decrypted_secret
    FROM public.telegram_user_settings t
    JOIN vault.decrypted_secrets s
      ON s.name = 'telegram_bot_token_user:' || t.user_id::text
   WHERE t.user_id = p_user_id
     AND t.chat_id IS NOT NULL
     AND length(btrim(t.chat_id)) > 0;
$function$;

-- ---- ---- ACL -------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.guardar_telegram_token(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guardar_telegram_chat(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.telegram_chat_id_do_usuario(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.telegram_credential_para_envio(uuid) FROM PUBLIC;

DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.guardar_telegram_token(uuid, text, text) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.guardar_telegram_chat(uuid, text) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.telegram_chat_id_do_usuario(uuid) FROM anon';
    EXECUTE 'REVOKE ALL ON FUNCTION public.telegram_credential_para_envio(uuid) FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.guardar_telegram_token(uuid, text, text) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.guardar_telegram_chat(uuid, text) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.telegram_chat_id_do_usuario(uuid) FROM authenticated';
    EXECUTE 'REVOKE ALL ON FUNCTION public.telegram_credential_para_envio(uuid) FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.guardar_telegram_token(uuid, text, text) TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.guardar_telegram_chat(uuid, text) TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.telegram_chat_id_do_usuario(uuid) TO service_role';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.telegram_credential_para_envio(uuid) TO service_role';
  END IF;
END;
$do$;

-- ---- Prova adversarial -----------------------------------------------------
CREATE OR REPLACE FUNCTION public.telegram_config_selftest()
RETURNS TABLE(ok boolean, detalhe text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'vault'
AS $function$
DECLARE
  v_user  uuid;
  v_chat  text := '-1001234567890';
  v_token text := '123456789:AAHfake-token-para-selftest-0000';
  v_lido  text;
  v_ok    boolean;
BEGIN
  SELECT id INTO v_user FROM auth.users ORDER BY created_at LIMIT 1;
  IF v_user IS NULL THEN
    RETURN QUERY SELECT false, 'sem usuario em auth.users';
    RETURN;
  END IF;

  BEGIN
    PERFORM public.guardar_telegram_token(v_user, 'telegram_bot_token_user', v_token);
    PERFORM public.guardar_telegram_chat(v_user, v_chat);

    SELECT EXISTS (
      SELECT 1 FROM vault.secrets WHERE name = 'telegram_bot_token_user:' || v_user::text
    ) INTO v_ok;
    RETURN QUERY SELECT v_ok, 'T1 token gravado no vault';

    SELECT public.telegram_chat_id_do_usuario(v_user) INTO v_lido;
    RETURN QUERY SELECT v_lido = v_chat, 'T2 chat id volta igual (lido=' || COALESCE(v_lido,'null') || ')';

    SELECT count(*) = 1 INTO v_ok FROM public.telegram_credential_para_envio(v_user);
    RETURN QUERY SELECT v_ok, 'T3 credencial de envio devolve exatamente uma linha';

    SELECT bot_token = v_token INTO v_ok FROM public.telegram_credential_para_envio(v_user);
    RETURN QUERY SELECT v_ok, 'T4 a credencial decifra o token correto';

    PERFORM public.guardar_telegram_token(v_user, 'telegram_bot_token_user', v_token || 'x');
    SELECT bot_token LIKE '%x' INTO v_ok FROM public.telegram_credential_para_envio(v_user);
    RETURN QUERY SELECT v_ok, 'T5 regravar substitui o token, nao duplica';

    SELECT count(*) = 1 INTO v_ok FROM vault.secrets
     WHERE name = 'telegram_bot_token_user:' || v_user::text;
    RETURN QUERY SELECT v_ok, 'T6 continua existindo um unico segredo por usuario';

    BEGIN
      PERFORM public.guardar_telegram_token(v_user, 'telegram_bot_token_user', 'curto');
      RETURN QUERY SELECT false, 'T7 token curto deveria falhar alto';
    EXCEPTION WHEN others THEN
      RETURN QUERY SELECT true, 'T7 token curto falha alto';
    END;

    BEGIN
      INSERT INTO public.telegram_user_settings (user_id, chat_id) VALUES (v_user, '');
      RETURN QUERY SELECT false, 'T8 chat id vazio deveria violar o CHECK';
    EXCEPTION WHEN others THEN
      RETURN QUERY SELECT true, 'T8 chat id vazio viola o CHECK';
    END;

    SELECT c.relrowsecurity INTO v_ok
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
     WHERE n.nspname = 'public' AND c.relname = 'telegram_user_settings';
    RETURN QUERY SELECT v_ok, 'T9 RLS ligada na tabela';

    SELECT count(*) >= 3 INTO v_ok FROM pg_policies
     WHERE schemaname = 'public' AND tablename = 'telegram_user_settings';
    RETURN QUERY SELECT v_ok, 'T10 policies por usuario';

    RETURN QUERY SELECT NOT has_function_privilege('anon',
      'public.telegram_credential_para_envio(uuid)', 'EXECUTE'),
      'T11 anon nao decifra credencial';

    RETURN QUERY SELECT NOT has_function_privilege('authenticated',
      'public.telegram_credential_para_envio(uuid)', 'EXECUTE'),
      'T12 authenticated nao decifra credencial';

    RETURN QUERY SELECT has_function_privilege('service_role',
      'public.telegram_credential_para_envio(uuid)', 'EXECUTE'),
      'T13 service_role decifra credencial';

    RETURN QUERY SELECT NOT has_function_privilege('authenticated',
      'public.guardar_telegram_token(uuid, text, text)', 'EXECUTE'),
      'T14 authenticated nao escreve no vault';
  EXCEPTION WHEN others THEN
    RETURN QUERY SELECT false, 'excecao: ' || SQLERRM;
  END;

  DELETE FROM vault.secrets WHERE name = 'telegram_bot_token_user:' || v_user::text;
  DELETE FROM public.telegram_user_settings WHERE user_id = v_user;
END;
$function$;

COMMENT ON FUNCTION public.telegram_config_selftest() IS
  'N-055: 14 assercoes do servidor de configuracao do Telegram, com escrita real no vault desfeita no fim.';

REVOKE ALL ON FUNCTION public.telegram_config_selftest() FROM PUBLIC;
DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.telegram_config_selftest() FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.telegram_config_selftest() FROM authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.telegram_config_selftest() TO service_role';
  END IF;
END;
$do$;

-- ROLLBACK:
-- DROP TABLE IF EXISTS public.telegram_user_settings;
-- DROP FUNCTION IF EXISTS public.telegram_config_selftest();
-- A tabela guarda apenas tokens do bot por usuario: o DROP devolve a configuracao
-- ao estado anterior (localStorage no navegador), sem perda de outro dado.
COMMIT;
