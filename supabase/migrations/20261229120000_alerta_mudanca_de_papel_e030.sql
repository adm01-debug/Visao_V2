-- E030 / N-154 — avisa os administradores quando alguem ganha ou perde um papel
-- de admin ou manager.
--
-- Antes, `audit_role_changes()` gravava a mudanca em `audit_logs` e parava ali:
-- quem promovia alguem a admin nao avisava ninguem, e a promocao indevida so
-- aparecia se alguem fosse ler a auditoria.
--
-- O alerta e inserido na propria funcao do gatilho, dentro da mesma transacao da
-- troca de papel: se o INSERT do alerta falhar, a troca tambem desfaz. Nenhum
-- e-mail ou nome vai na mensagem — so o papel e o id do usuario.
--
-- Severidade: `high`. Tipo: `security` (o enum alert_type nao tem valor livre e
-- `security` e o que as telas de alerta ja mostram como prioridade).
--
-- Rollback: reaplicar o corpo anterior de `audit_role_changes()` (o mesmo que
-- existe em 20260405200047_03f0d3b4-c12d-422d-93f5-fe3c9cbed6ee.sql), sem os
-- INSERTs em `alerts`. Nenhuma coluna ou tabela nova e criada.

BEGIN;

CREATE OR REPLACE FUNCTION public.audit_role_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id UUID;
  _papel_relevante BOOLEAN;
  _papel TEXT;
BEGIN
  _user_id := COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid);

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, new_values)
    VALUES (_user_id, 'role_assigned', 'user_roles', NEW.id,
            jsonb_build_object('user_id', NEW.user_id, 'role', NEW.role));

    _papel_relevante := NEW.role IN ('admin', 'manager');
    _papel := NEW.role::text;

  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
    VALUES (_user_id, 'role_updated', 'user_roles', NEW.id,
            jsonb_build_object('role', OLD.role),
            jsonb_build_object('role', NEW.role));

    _papel_relevante := OLD.role IN ('admin', 'manager') OR NEW.role IN ('admin', 'manager');
    _papel := OLD.role::text || ' -> ' || NEW.role::text;

  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, old_values)
    VALUES (_user_id, 'role_removed', 'user_roles', OLD.id,
            jsonb_build_object('user_id', OLD.user_id, 'role', OLD.role));

    _papel_relevante := OLD.role IN ('admin', 'manager');
    _papel := OLD.role::text;
  END IF;

  -- Avisa os administradores que ja existiam. O proprio alvo nao precisa do
  -- aviso de que recebeu o papel, mas nao ha como saber quem e o alvo no
  -- DELETE sem consultar; os dois casos sao raros e o ruido e baixo.
  IF COALESCE(_papel_relevante, false) THEN
    INSERT INTO public.alerts (
      user_id, camera_name, type, severity, message, is_test
    )
    SELECT
      ur.user_id,
      'Seguranca de acesso',
      'security'::public.alert_type,
      'high'::public.rule_severity,
      format(
        'Mudanca de papel de acesso (%s) no usuario %s. Confira se foi autorizada.',
        _papel,
        COALESCE(
          CASE WHEN TG_OP = 'DELETE' THEN OLD.user_id ELSE NEW.user_id END,
          '00000000-0000-0000-0000-000000000000'::uuid
        )
      ),
      false
    FROM public.user_roles ur
    WHERE ur.role = 'admin'
      AND ur.user_id <> _user_id;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.audit_role_changes() FROM PUBLIC, anon, authenticated;

COMMIT;