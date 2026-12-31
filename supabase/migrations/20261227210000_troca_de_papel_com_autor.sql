-- Troca de papel passa a registrar quem trocou.
--
-- A edge admin-users chama replace_user_role com service_role, entao auth.uid()
-- chega nulo ao gatilho: audit_logs gravava o autor zerado e o aviso nao sabia
-- quem foi. A funcao ja recebe e confere _admin_id; agora ela o informa ao
-- gatilho por uma variavel que so vale dentro da transacao.
--
-- role_updated passa a guardar tambem o user_id de antes e o de depois.
-- Depende de 20261226120000 (aviso de mudanca de papel).

BEGIN;

CREATE OR REPLACE FUNCTION public.replace_user_role(
  _target_user_id uuid, _new_role public.app_role, _admin_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _admin_id IS NULL THEN
    RAISE EXCEPTION 'admin_id ausente' USING ERRCODE = '42501';
  END IF;

  IF auth.uid() IS NOT NULL AND auth.uid() <> _admin_id THEN
    RAISE EXCEPTION 'admin_id diferente do usuario da sessao' USING ERRCODE = '42501';
  END IF;

  IF NOT public.has_role(_admin_id, 'admin') THEN
    RAISE EXCEPTION 'Acesso negado. Apenas administradores.' USING ERRCODE = '42501';
  END IF;

  IF _admin_id = _target_user_id THEN
    RAISE EXCEPTION 'Não é possível alterar sua própria role' USING ERRCODE = '22023';
  END IF;

  PERFORM set_config('app.autor_da_troca_de_papel', _admin_id::text, true);
  DELETE FROM public.user_roles WHERE user_id = _target_user_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (_target_user_id, _new_role);
  PERFORM set_config('app.autor_da_troca_de_papel', '', true);
END;
$$;

REVOKE ALL ON FUNCTION public.replace_user_role(uuid, public.app_role, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.replace_user_role(uuid, public.app_role, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.audit_role_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _autor UUID;
  _user_id UUID;
  _afetado UUID;
  _papel_novo TEXT;
  _papel_antigo TEXT;
  _relevante BOOLEAN;
  _titulo TEXT;
  _mensagem TEXT;
BEGIN
  -- Pela tela, a troca chega com service_role: quem trocou vem de replace_user_role.
  _autor := COALESCE(
    auth.uid(), NULLIF(current_setting('app.autor_da_troca_de_papel', true), '')::uuid
  );
  _user_id := COALESCE(_autor, '00000000-0000-0000-0000-000000000000'::uuid);

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, new_values)
    VALUES (_user_id, 'role_assigned', 'user_roles', NEW.id,
            jsonb_build_object('user_id', NEW.user_id, 'role', NEW.role));

    _afetado := NEW.user_id;
    _papel_novo := NEW.role::text;
    _papel_antigo := NULL;
    _relevante := _papel_novo IN ('admin', 'manager');
    _titulo := 'Novo acesso elevado atribuido';

  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
    VALUES (_user_id, 'role_updated', 'user_roles', NEW.id,
            jsonb_build_object('user_id', OLD.user_id, 'role', OLD.role),
            jsonb_build_object('user_id', NEW.user_id, 'role', NEW.role));

    _afetado := COALESCE(NEW.user_id, OLD.user_id);
    _papel_novo := NEW.role::text;
    _papel_antigo := OLD.role::text;
    -- A linha passou para outra pessoa: para ela, o papel e novo.
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      _papel_antigo := NULL;
    END IF;
    _relevante := _papel_novo IS DISTINCT FROM _papel_antigo
      AND (_papel_novo IN ('admin', 'manager') OR _papel_antigo IN ('admin', 'manager'));
    _titulo := 'Papel de usuario alterado';

  ELSE
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, old_values)
    VALUES (_user_id, 'role_removed', 'user_roles', OLD.id,
            jsonb_build_object('user_id', OLD.user_id, 'role', OLD.role));

    _afetado := OLD.user_id;
    _papel_novo := NULL;
    _papel_antigo := OLD.role::text;
    _relevante := _papel_antigo IN ('admin', 'manager');
    _titulo := 'Acesso elevado removido';
  END IF;

  IF _relevante THEN
    _mensagem := format(
      '%s. O usuario %s passou do papel %s para %s, por %s. Se nao reconhece, confira em Usuarios.',
      _titulo,
      left(_afetado::text, 8) || '...',
      COALESCE(_papel_antigo, 'nenhum'),
      COALESCE(_papel_novo, 'nenhum'),
      COALESCE(left(_autor::text, 8) || '...', 'autor nao identificado')
    );

    BEGIN
      INSERT INTO public.alerts (user_id, camera_name, type, severity, message)
      SELECT
        ur.user_id,
        'Usuarios e permissoes',
        'access'::public.alert_type,
        'high'::public.rule_severity,
        _mensagem
      FROM public.user_roles ur
      -- user_roles nao tem chave para auth.users: papel de conta apagada
      -- derrubaria o aviso de todos (alerts_user_id_fkey).
      JOIN auth.users conta ON conta.id = ur.user_id
      WHERE ur.role = 'admin'
        AND ur.user_id <> _afetado;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'aviso de mudanca de papel nao gravado: %', SQLERRM;
    END;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

-- So o gatilho chama.
REVOKE ALL ON FUNCTION public.audit_role_changes() FROM PUBLIC, anon, authenticated;

COMMIT;

-- ROLLBACK: reaplicar replace_user_role de 20260712203138 e audit_role_changes
-- de 20261226120000, e repetir os REVOKE acima.
