/**
 * VISÃO — Rule ⇔ Zone spatial matcher
 *
 * Uso: chame `matchesRuleZone(rule, detection, zonesById)` no avaliador
 * client-side de regras (ou reuse a lógica em edge functions) para descartar
 * detecções que caíram fora do polígono/círculo cadastrado para a regra.
 *
 * Regras sem `zone_id` (toda a imagem) sempre casam.
 */
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { isBoxInZone, isPointInPolygon, normalizeZoneGeometry } from '@/types/zones/helpers';
import type { Zone, ZoneGeometry, Point } from '@/types/zones/types';

export interface RuleZoneDetection {
  bounding_box?: { x: number; y: number; width: number; height: number } | null;
  point?: Point | null;
}

export interface RuleLike {
  zone_id?: string | null;
}

/**
 * Zona no formato que o matcher precisa. A linha do banco traz o JSONB `points`
 * cru, nao `geometry`; `useZonesById` normaliza antes de montar o mapa.
 */
export interface ZoneLike {
  id: string;
  enabled?: boolean;
  is_active?: boolean;
  geometry?: ZoneGeometry | null;
  /** JSONB cru de `public.zones`, caso a linha venha direto do banco. */
  points?: unknown;
}

/**
 * Retorna true se a detecção casa com a zona da regra.
 * - Regra sem zona → sempre true.
 * - Zona não encontrada / inativa → false (fail-closed).
 */
export function matchesRuleZone(
  rule: RuleLike,
  detection: RuleZoneDetection,
  zonesById: Map<string, ZoneLike>
): boolean {
  if (!rule.zone_id) return true;
  const zone = zonesById.get(rule.zone_id);
  if (!zone) return false;
  if (zone.enabled === false || zone.is_active === false) return false;
  const geometry = zone.geometry ?? normalizeZoneGeometry(zone.points);
  if (!geometry) return false;
  if (detection.bounding_box) {
    return isBoxInZone(detection.bounding_box, { geometry } as Zone);
  }
  if (detection.point) {
    if (geometry.shape === 'circle' && geometry.center && typeof geometry.radius === 'number') {
      const dx = detection.point.x - geometry.center.x;
      const dy = detection.point.y - geometry.center.y;
      return Math.sqrt(dx * dx + dy * dy) <= geometry.radius;
    }
    return isPointInPolygon(detection.point, extractPoints(geometry));
  }
  return false;
}

function extractPoints(geometry: ZoneGeometry): Point[] {
  if (geometry.shape === 'polygon' || geometry.shape === 'rectangle') return geometry.points;
  return [];
}

/**
 * Hook cacheado (60s) que devolve o mapa de zonas ativas indexado por id,
 * pronto para alimentar `matchesRuleZone`.
 */
export function useZonesById(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ['zones-by-id'],
    enabled: options.enabled ?? true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('zones')
        .select('id, is_active, points')
        .eq('is_active', true);
      if (error) throw error;
      const map = new Map<string, ZoneLike>();
      for (const row of data || []) {
        const geometry = normalizeZoneGeometry(row.points);
        if (!geometry) continue;
        map.set(row.id, { id: row.id, is_active: row.is_active ?? true, geometry });
      }
      return map;
    },
    staleTime: 60_000,
  });
}
