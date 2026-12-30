\set ON_ERROR_STOP on
-- Desfazer de 20261230204000_apply_camera_setup_auditoria_colunas_reais (E110).
--
-- Aquela migration corrigiu `apply_camera_setup` para gravar auditoria nas
-- colunas reais de `audit_logs`. Desfazer devolve o corpo anterior, o de
-- 20260722203150_7b9c8d81-..., que aponta para `resource_type`,
-- `resource_id` e `metadata` — colunas que nunca existiram.
--
-- ATENCAO: o corpo anterior e defeituoso. Com ele, o assistente de
-- configuracao de camera cria zonas e regras, chega na auditoria e aborta a
-- transacao inteira: nada e gravado. So volte para este corpo se precisar
-- comparar com o estado de antes; em uso normal, desfazer aqui e regredir.
--
-- O corpo abaixo foi copiado de 20260722203150_7b9c8d81-074f-47f2-b4f3-
-- 13a81a5e241c.sql, linhas 2 a 92, conferido byte a byte contra
-- pg_get_functiondef em producao (md5 do prosrc: 6eaa5257fec967245aedb84466a8aa5c).
--
-- Consequencia imediata: `apply_camera_setup` volta a falhar. Antes de rodar,
-- confirme que quer mesmo o defeito de volta.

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
  INSERT INTO public.audit_logs (user_id, action, resource_type, resource_id, metadata)
  VALUES (
    _uid, 'wizard.camera_setup.applied', 'camera', _camera_id,
    jsonb_build_object(
      'zone_ids', to_jsonb(_zone_ids),
      'rule_ids', to_jsonb(_rule_ids),
      'zones_count', array_length(_zone_ids, 1),
      'rules_count', array_length(_rule_ids, 1)
    )
  );

  RETURN jsonb_build_object(
    'ok', true,
    'camera_id', _camera_id,
    'zone_ids', to_jsonb(_zone_ids),
    'rule_ids', to_jsonb(_rule_ids)
  );
END;
$$;
COMMIT;
