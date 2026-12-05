/**
 * Public API v1 — Schemas Zod (Onda 56).
 *
 * Valida payloads das rotas mutáveis da /public-api.
 * Erros retornam 400 com detalhes machine-readable.
 */
import { z } from 'https://deno.land/x/zod@v3.23.8/mod.ts';

const uuid = z.string().uuid();
const isoDate = z.string().datetime({ offset: true }).optional();

/** POST /v1/cameras/:id/arm | disarm */
export const armDisarmSchema = z
  .object({
    reason: z.string().trim().min(1).max(500).optional(),
    scheduled_until: isoDate,
  })
  .strict();

/** POST /v1/alerts/:id/acknowledge */
export const acknowledgeAlertSchema = z
  .object({
    note: z.string().trim().max(1000).optional(),
  })
  .strict();

/** POST /v1/panic */
export const panicSchema = z
  .object({
    camera_id: uuid.optional(),
    latitude: z.number().gte(-90).lte(90).optional(),
    longitude: z.number().gte(-180).lte(180).optional(),
    message: z.string().trim().max(500).optional(),
  })
  .strict();

/**
 * POST /v1/trigger-alert
 * Dispara um alerta manual (integração externa). `camera_id` é opcional quando
 * o `camera_name` é informado. Enums espelham o banco: `alert_type` e `rule_severity`.
 */
export const ALERT_TYPES = [
  'security',
  'safety',
  'operations',
  'access',
  'analytics',
  'absence',
  'agglomeration',
  'anomaly',
  'panic',
  'arm_disarm',
  'scene_change',
  'camera_offline',
  'recurrent_vehicle',
  'qr_code_event',
  'relay_purge_stalled',
] as const;
export const ALERT_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;

export const triggerAlertSchema = z
  .object({
    camera_id: uuid.optional(),
    camera_name: z.string().trim().min(1).max(200).optional(),
    type: z.enum(ALERT_TYPES).default('security'),
    severity: z.enum(ALERT_SEVERITIES).default('medium'),
    message: z.string().trim().min(1).max(1000),
    thumbnail: z.string().url().max(2048).optional(),
    occurred_at: isoDate,
  })
  .strict()
  .refine((v) => Boolean(v.camera_id || v.camera_name), {
    message: 'Informe camera_id ou camera_name',
    path: ['camera_id'],
  });

/** GET /v1/clips/:id/url?ttl=... */
export const clipUrlQuerySchema = z
  .object({
    ttl: z.coerce.number().int().min(60).max(604800).default(3600),
  })
  .strict();

/** GET /v1/events/summary?from&to */
export const eventsSummaryQuerySchema = z
  .object({
    from: isoDate,
    to: isoDate,
    group_by: z.enum(['day', 'hour', 'camera', 'severity']).default('day'),
  })
  .strict();

export type ArmDisarmInput = z.infer<typeof armDisarmSchema>;
export type AcknowledgeAlertInput = z.infer<typeof acknowledgeAlertSchema>;
export type PanicInput = z.infer<typeof panicSchema>;
export type TriggerAlertInput = z.infer<typeof triggerAlertSchema>;

/**
 * Wrapper padrão para validar body JSON.
 * Retorna { data } em sucesso ou { error } com issues Zod normalizados.
 */
export function parseBody<T>(
  schema: z.ZodType<T>,
  raw: unknown
): { data: T } | { error: { message: string; issues: Array<{ path: string; message: string }> } } {
  const r = schema.safeParse(raw);
  if (r.success) return { data: r.data };
  return {
    error: {
      message: 'Payload inválido',
      issues: r.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    },
  };
}
