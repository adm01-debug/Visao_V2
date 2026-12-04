BEGIN;

-- Regra padrao de camera offline para quem ja tem regras ativas.
--
-- Ate aqui a fila do motor de regras era 100% `camera_offline` e nenhuma regra
-- existente cobria esse tipo (o mapa de condicoes nem tinha a entrada). A
-- condicao foi adicionada em process-automation-rules/engine.ts; esta migration
-- cria a regra para os usuarios que ja usam o motor, sem duplicar para quem
-- criar depois pela interface.
INSERT INTO public.rules (
  name,
  description,
  category,
  severity,
  conditions,
  actions,
  cameras,
  is_active,
  user_id
)
SELECT
  'Camera offline',
  'Dispara quando uma camera perde conexao e para de enviar imagem.',
  'operations'::public.rule_category,
  'high'::public.rule_severity,
  '[{"type": "camera_offline", "value": 1, "operator": "equals"}]'::jsonb,
  ARRAY['alert', 'notify']::public.rule_action[],
  ARRAY[]::text[],
  true,
  r.user_id
FROM (SELECT DISTINCT user_id FROM public.rules WHERE is_active) AS r
WHERE NOT EXISTS (
  SELECT 1
  FROM public.rules x
  WHERE x.user_id = r.user_id
    AND x.conditions::text LIKE '%camera_offline%'
);

-- ROLLBACK:
-- DELETE FROM public.rules
--  WHERE name = 'Camera offline'
--    AND conditions::text LIKE '%camera_offline%';

COMMIT;
