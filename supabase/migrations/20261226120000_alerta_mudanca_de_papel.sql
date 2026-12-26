-- E030 (N-154): aviso aos administradores quando alguem muda de papel.
--
-- A auditoria em audit_logs continua exatamente como esta. O que muda e que,
-- quando o papel novo ou o antigo for admin ou manager, cada administrador
-- recebe um alerta de severidade high. O texto nao carrega e-mail nem nome:
-- so o papel, o id do usuario afetado e o id do registro em user_roles.
--
-- Semantica do UPDATE de user_roles: o papel muda de OLD.role para NEW.role.
-- A regra antiga usava o claim `role` do JWT; aqui a fonte e a tabela.

BEGIN;

-- O CHECK alerts_camera_name_not_blank exige texto nao vazio. Alerta de papel
-- nao pertence a camera: usa o rotulo fixo abaixo.
CREATE OR REPLACE FUNCTION public.audit_role_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id UUID;
  _afetado UUID;
  _papel_novo TEXT;
  _papel_antigo TEXT;
  _relevante BOOLEAN;
  _titulo TEXT;
  _mensagem TEXT;
BEGIN
  _user_id := COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid);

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
            jsonb_build_object('role', OLD.role),
            jsonb_build_object('role', NEW.role));

    _afetado := COALESCE(NEW.user_id, OLD.user_id);
    _papel_novo := NEW.role::text;
    _papel_antigo := OLD.role::text;
    _relevante := _papel_novo IN ('admin', 'manager') OR _papel_antigo IN ('admin', 'manager');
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
      'O usuario %s passou do papel %s para %s. Se nao reconhece, confira em Usuarios.',
      left(_afetado::text, 8) || '...',
      COALESCE(_papel_antigo, 'nenhum'),
      COALESCE(_papel_novo, 'nenhum')
    );

    INSERT INTO public.alerts (user_id, camera_name, type, severity, title, message, metadata)
    SELECT
      ur.user_id,
      'Usuarios e permissoes',
      'access',
      'high',
      _titulo,
      _mensagem,
      jsonb_build_object(
        'tipo', 'role_changed',
        'alvo', _afetado,
        'papel_anterior', _papel_antigo,
        'papel_novo', _papel_novo,
        'user_role_id', COALESCE(NEW.id, OLD.id),
        'autor', _user_id
      )
    FROM public.user_roles ur
    WHERE ur.role = 'admin'
      AND ur.user_id <> _afetado;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;

-- ROLLBACK:
--   BEGIN;
--   -- Reaplica o corpo anterior de audit_role_changes() (somente audit_logs,
--   -- sem o INSERT em alerts), disponivel em
--   -- supabase/migrations/20260405200047_03f0d3b4-c12d-422d-93f5-fe3c9cbed6ee.sql.
--   COMMIT;
--   Os alertas ja gravados permanecem na tabela alerts.
