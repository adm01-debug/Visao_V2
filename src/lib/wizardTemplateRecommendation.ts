/**
 * Wave 4 — Templates contextuais por tipo de zona.
 * Sugere quais templates fazem sentido para o tipo semântico da zona.
 */
import type { ZoneType } from '@/types/zones/types';

export type TemplateId =
  | 'intrusion'
  | 'loitering'
  | 'perimeter_violation'
  | 'abandoned_object'
  | 'restricted_zone'
  | 'ppe_monitoring'
  | 'alpr_dwell'
  | 'queue_length'
  | 'occupancy_limit';

export const TEMPLATE_BY_ZONE_TYPE: Record<ZoneType, TemplateId[]> = {
  restricted: ['intrusion', 'restricted_zone', 'perimeter_violation'],
  counting: ['occupancy_limit'],
  tripwire: ['perimeter_violation', 'intrusion'],
  dwell: ['loitering', 'abandoned_object'],
  occupancy: ['occupancy_limit'],
  parking: ['alpr_dwell', 'loitering'],
  queue: ['queue_length', 'loitering'],
  safety: ['ppe_monitoring'],
  custom: ['intrusion', 'loitering', 'restricted_zone'],
};

export function recommendTemplates(zoneTypes: ZoneType[]): TemplateId[] {
  const set = new Set<TemplateId>();
  for (const t of zoneTypes) {
    for (const tpl of TEMPLATE_BY_ZONE_TYPE[t] ?? []) set.add(tpl);
  }
  return Array.from(set);
}

/** Template -> tipo de condicao que o formulario de regra entende (`CONDITION_TYPES`). */
export const TEMPLATE_CONDITION: Record<TemplateId, string> = {
  intrusion: 'restricted_area',
  loitering: 'loitering',
  perimeter_violation: 'perimeter_breach',
  abandoned_object: 'object_left',
  restricted_zone: 'restricted_area',
  ppe_monitoring: 'no_ppe',
  alpr_dwell: 'vehicle_detection',
  queue_length: 'people_count',
  occupancy_limit: 'crowd_density',
};

/** Tipos de condicao sugeridos para as zonas informadas, sem duplicata. */
export function suggestConditionsForZones(zoneTypes: ZoneType[]): string[] {
  const set = new Set<string>();
  for (const tpl of recommendTemplates(zoneTypes)) set.add(TEMPLATE_CONDITION[tpl]);
  return Array.from(set);
}
