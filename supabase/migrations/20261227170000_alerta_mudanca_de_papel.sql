-- E030 -- Aviso aos administradores quando alguem muda de papel.
--
-- A auditoria de papel ja existia (`audit_role_changes`, gravando `role_assigned`,
-- `role_updated` e `role_removed` em `audit_logs`), mas parava ai: uma promocao
-- indevida a administrador so era percebida por quem fosse ler o log.
--
-- Esta migration recria a funcao do zero, mantendo a auditoria intacta e
-- inserindo 1 alerta por administrador quando o papel novo OU o antigo for
-- `admin` ou `manager`.
--
-- Decisoes:
--   * `user_id` do alerta e o administrador que recebe, nao o promovido.
--   * Nenhum e-mail e nenhum nome na mensagem: so o id do usuario e os papeis.
--   * `type = 'anomaly'` porque o enum `alert_type` nao tem `role_changed` e
--     acrescentar valor de enum nao roda dentro de transacao com BEGIN/COMMIT.
--     A distincao fica em `message` e no prefixo do `metadata.kind`.
--   * Reaproveita o trigger existente `trg_audit_role_changes` (sem recriar
--     trigger, sem janela sem auditoria).

BEGIN;

CREATE OR REPLACE FUNCTION public.audit_role_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id UUID;
  _papeis_afetados app_role[];
  _afetado UUID;
  _papel_antigo TEXT;
  _papel_novo TEXT;
BEGIN
  _user_id := COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid);

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, new_values)
    VALUES (_user_id, 'role_assigned', 'user_roles', NEW.id,
            jsonb_build_object('user_id', NEW.user_id, 'role', NEW.role));
    _papeis_afetados := ARRAY[NEW.role];
    _afetado := NEW.user_id;

  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
    VALUES (_user_id, 'role_updated', 'user_roles', NEW.id,
            jsonb_build_object('role', OLD.role),
            jsonb_build_object('role', NEW.role));
    _papeis_afetados := ARRAY[OLD.role, NEW.role];
    _afetado := NEW.user_id;

  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, old_values)
    VALUES (_user_id, 'role_removed', 'user_roles', OLD.id,
            jsonb_build_object('user_id', OLD.user_id, 'role', OLD.role));
    _papeis_afetados := ARRAY[OLD.role];
    _afetado := OLD.user_id;
  ELSE
    RETURN NULL;
  END IF;

  -- Alerta so quando admin/manager entra ou sai da jogada. Promocao de viewer
  -- para operator nao interessa a seguranca da conta.
  -- NEW e OLD so valem nos ramos em que o record existe: guardar os textos em
  -- variaveis antes do IF evita "record NEW is not assigned yet" em DELETE.
  IF _papeis_afetados && ARRAY['admin', 'manager']::app_role[] THEN
    _papel_antigo := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE OLD.role::text END;
    _papel_novo := CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE NEW.role::text END;

    INSERT INTO public.alerts (user_id, type, severity, message, camera_name, metadata)
    SELECT
      ur_adm.user_id,
      'anomaly'::alert_type,
      'high'::rule_severity,
      format(
        'Papel alterado: %s. Antes: %s. Depois: %s.',
        CASE TG_OP
          WHEN 'INSERT' THEN 'papel concedido'
          WHEN 'UPDATE' THEN 'papel trocado'
          ELSE 'papel removido'
        END,
        COALESCE(_papel_antigo, '-'),
        COALESCE(_papel_novo, '-')
      ),
      'Alteracao de papel',
      jsonb_build_object(
        'kind', 'role_changed',
        'operacao', TG_OP,
        'afetado', _afetado,
        'papel_antigo', _papel_antigo,
        'papel_novo', _papel_novo,
        'quem_alterou', _user_id
      )
    FROM public.user_roles ur_adm
    WHERE ur_adm.role = 'admin'
      AND ur_adm.user_id <> _afetado;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

COMMENT ON FUNCTION public.audit_role_changes() IS
  'E030: audita mudanca de papel em audit_logs e avisa cada administrador quando admin/manager entra ou sai.';

-- Mesmas travas da 20261210160001: so o trigger chama.
REVOKE ALL ON FUNCTION public.audit_role_changes() FROM PUBLIC, anon, authenticated;

COMMIT;

-- ROLLBACK: recria audit_role_changes() na versao anterior (so audita, sem alerta) e repete o REVOKE.
-- BEGIN;
-- CREATE OR REPLACE FUNCTION public.audit_role_changes()
-- RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $rb$
-- DECLARE _user_id UUID;
-- BEGIN
--   _user_id := COALESCE(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid);
--   IF TG_OP = 'INSERT' THEN
--     INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, new_values)
--     VALUES (_user_id, 'role_assigned', 'user_roles', NEW.id,
--             jsonb_build_object('user_id', NEW.user_id, 'role', NEW.role));
--     RETURN NEW;
--   ELSIF TG_OP = 'UPDATE' THEN
--     INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, old_values, new_values)
--     VALUES (_user_id, 'role_updated', 'user_roles', NEW.id,
--             jsonb_build_object('role', OLD.role), jsonb_build_object('role', NEW.role));
--     RETURN NEW;
--   ELSIF TG_OP = 'DELETE' THEN
--     INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, old_values)
--     VALUES (_user_id, 'role_removed', 'user_roles', OLD.id,
--             jsonb_build_object('user_id', OLD.user_id, 'role', OLD.role));
--     RETURN OLD;
--   END IF;
-- END;
-- $rb$;
-- REVOKE ALL ON FUNCTION public.audit_role_changes() FROM PUBLIC, anon, authenticated;
-- COMMIT;