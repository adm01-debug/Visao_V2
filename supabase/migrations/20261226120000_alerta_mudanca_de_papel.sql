-- E030 (N-154): aviso aos administradores quando alguem muda de papel.
--
-- A auditoria em audit_logs continua exatamente como esta. O que muda e que,
-- quando o papel novo ou o antigo for admin ou manager, cada administrador
-- recebe um alerta de severidade high. O texto nao carrega e-mail nem nome:
-- so o papel, o inicio do id do usuario afetado e o de quem mudou. O registro
-- completo fica em audit_logs.
--
-- Falha ao gravar o alerta nao desfaz a mudanca de papel: tirar o acesso de
-- alguem nao pode depender do aviso.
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
      -- A tela troca papel pela chave de servico, sem auth.uid().
      COALESCE(left(auth.uid()::text, 8) || '...', 'autor nao identificado')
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

-- ROLLBACK:
--   BEGIN;
--   -- Reaplica o corpo anterior de audit_role_changes() (somente audit_logs,
--   -- sem o INSERT em alerts), disponivel em
--   -- supabase/migrations/20260405200047_03f0d3b4-c12d-422d-93f5-fe3c9cbed6ee.sql.
--   COMMIT;
--   Os alertas ja gravados permanecem na tabela alerts.
