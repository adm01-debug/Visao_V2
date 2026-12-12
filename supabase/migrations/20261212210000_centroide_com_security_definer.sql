-- Fecha o gate `db:check:heatmap-snapshots` (N-109): `zone_centroid` nasceu
-- sem `SECURITY DEFINER` na migration do produtor, e o gate exige DEFINER nas
-- quatro funcoes do produtor (regra do repo para RPC em `public`).
--
-- A funcao e pura (so matematica sobre jsonb, nao toca tabela), entao DEFINER
-- nao amplia superficie: quem executa ja podia calcular o centroide. O
-- `search_path` fixo vem da definicao original e nao muda.
--
-- ROLLBACK:
--   CREATE OR REPLACE FUNCTION public.zone_centroid(p_points jsonb) ... (sem o atributo de definer,
--   como estava em 20261212120000_heatmap_snapshots_produtor.sql)

BEGIN;

CREATE OR REPLACE FUNCTION public.zone_centroid(p_points jsonb)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH elems AS (
    SELECT CASE
             WHEN jsonb_typeof(e) = 'array' THEN
               jsonb_build_object('x', e->>0, 'y', e->>1)
             ELSE e
           END AS p
      FROM jsonb_array_elements(
             CASE
               WHEN jsonb_typeof(p_points->'coordinates') = 'array'
                 THEN p_points->'coordinates'
               WHEN jsonb_typeof(p_points) = 'array'
                 THEN p_points
               ELSE '[]'::jsonb
             END
           ) AS e
  ), nums AS (
    SELECT (p->>'x')::numeric AS x, (p->>'y')::numeric AS y
      FROM elems
     WHERE p ? 'x' AND p ? 'y'
       AND (p->>'x') ~ '^-?[0-9]+(\.[0-9]+)?$'
       AND (p->>'y') ~ '^-?[0-9]+(\.[0-9]+)?$'
  )
  SELECT CASE WHEN count(*) = 0 THEN NULL
              ELSE jsonb_build_object(
                     'x', round(avg(x), 2),
                     'y', round(avg(y), 2))
         END
    FROM nums;
$function$;

COMMENT ON FUNCTION public.zone_centroid(jsonb) IS
  'Centroide de zones.points (coordinates:[{x,y}] ou array direto). NULL quando nao ha coordenada legivel.';

COMMIT;
