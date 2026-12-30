-- E110: `apply_camera_setup` grava auditoria em colunas que nao existem.
--
-- Schema real de `audit_logs` (20260405195719_...sql:2 + severity/details de
-- 20260513174133_...sql:1): id, user_id, action, entity_type, entity_id,
-- old_values, new_values, ip_address, user_agent, created_at, severity,
-- details. `resource_type`, `resource_id` e `metadata` NUNCA existiram.
--
-- A funcao em 20260722203150_..., linha 74, faz:
--   INSERT INTO public.audit_logs (user_id, action, resource_type, resource_id, metadata)
-- Em tempo de execucao isso levanta `column "resource_type" of relation
-- "audit_logs" does not exist` e a transacao inteira aborta. Como a auditoria
-- e o ultimo passo de `apply_camera_setup`, o assistente de configuracao da
-- camera criava zonas e regras, chegava na auditoria e desfazia TUDO. O
-- usuario preenchia o assistente e nada era gravado.
--
-- O arquivo de origem nao pode ser editado: a versao ja esta em
-- `supabase_migrations.schema_migrations` e editar nao reaplica. A correcao
-- vem aqui, com o mesmo corpo e apenas as colunas certas.

-- ROLLBACK: recriar `apply_camera_setup` com o corpo de
-- 20260722203150_7b9c8d81-074f-47f2-b4f3-13a81a5e241c.sql. Aquele corpo
-- aponta para colunas inexistentes e aborta em producao, entao reverter
-- devolve o defeito - nao ha comportamento bom a preservar.

BEGIN;
CREATE OR REPLACE FUNCTION public.apply_camera_setup(
  _camera_id uuid,
  _zones jsonb,
  _rules jsonb
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _owns boolean;
  _z jsonb;
  _r jsonb;
  _new_zone_id uuid;
  _new_rule_id uuid;
  _zone_ids uuid[] := ARRAY[]::uuid[];
  _rule_ids uuid[] := ARRAY[]::uuid[];
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.cameras WHERE id = _camera_id AND user_id = _uid
  ) INTO _owns;

  IF NOT _owns THEN
    RAISE EXCEPTION 'camera_not_found_or_forbidden' USING ERRCODE = '42501';
  END IF;

  -- Inserir zonas
  FOR _z IN SELECT * FROM jsonb_array_elements(COALESCE(_zones, '[]'::jsonb))
  LOOP
    INSERT INTO public.zones (camera_id, user_id, name, type, points, color)
    VALUES (
      _camera_id, _uid,
      COALESCE(_z->>'name', 'Zona'),
      COALESCE(_z->>'type', 'custom'),
      COALESCE(_z->'points', '[]'::jsonb),
      COALESCE(_z->>'color', 'hsl(var(--primary))')
    )
    RETURNING id INTO _new_zone_id;
    _zone_ids := array_append(_zone_ids, _new_zone_id);
  END LOOP;

  -- Inserir regras
  FOR _r IN SELECT * FROM jsonb_array_elements(COALESCE(_rules, '[]'::jsonb))
  LOOP
    INSERT INTO public.rules (
      user_id, name, description, category, severity,
      conditions, actions, cameras, zone_id,
      schedule_cron, schedule_tz, is_active
    ) VALUES (
      _uid,
      COALESCE(_r->>'name', 'Regra'),
      _r->>'description',
      COALESCE(_r->>'category', 'security')::rule_category,
      COALESCE(_r->>'severity', 'medium')::rule_severity,
      COALESCE(_r->'conditions', '[]'::jsonb),
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(_r->'actions'))::rule_action[], ARRAY[]::rule_action[]),
      ARRAY[_camera_id],
      NULLIF(_r->>'zone_id','')::uuid,
      _r->>'schedule_cron',
      COALESCE(_r->>'schedule_tz', 'America/Sao_Paulo'),
      COALESCE((_r->>'is_active')::boolean, true)
    )
    RETURNING id INTO _new_rule_id;
    _rule_ids := array_append(_rule_ids, _new_rule_id);
  END LOOP;

  -- Auditoria
  INSERT INTO public.audit_logs (user_id, action, entity_type, entity_id, new_values, severity)
  VALUES (
    _uid, 'wizard.camera_setup.applied', 'camera', _camera_id,
    jsonb_build_object(
      'zone_ids', to_jsonb(_zone_ids),
      'rule_ids', to_jsonb(_rule_ids),
      'zones_count', array_length(_zone_ids, 1),
      'rules_count', array_length(_rule_ids, 1)
    ),
    'info'
  );

  RETURN jsonb_build_object(
    'ok', true,
    'camera_id', _camera_id,
    'zone_ids', to_jsonb(_zone_ids),
    'rule_ids', to_jsonb(_rule_ids)
  );
END;
$$;

-- Grants iguais aos da migration de origem (linhas 94-95): anon nao executa.
REVOKE ALL ON FUNCTION public.apply_camera_setup(uuid, jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.apply_camera_setup(uuid, jsonb, jsonb) TO authenticated;

COMMIT;
