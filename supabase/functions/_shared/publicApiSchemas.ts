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

/** POST /v1/cameras (N-184) */
export const createCameraSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    location: z.string().trim().min(1).max(300),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .strict();

/** PATCH /v1/cameras/:id (N-184) — `version` opcional liga o controle otimista. */
export const updateCameraSchema = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    location: z.string().trim().min(1).max(300).optional(),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    version: z.number().int().min(1).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nada para atualizar' });

/** POST /v1/recordings (N-184) — registra um clipe já gravado pelo equipamento. */
export const createRecordingSchema = z
  .object({
    camera_id: uuid,
    file_url: z.string().trim().min(1).max(2048),
    // Obrigatórios aqui: sem início e fim não há clipe para calcular duração.
    start_time: z.string().datetime({ offset: true }),
    end_time: z.string().datetime({ offset: true }),
    duration: z.number().int().min(0).max(86400).optional(),
    thumbnail_url: z.string().trim().min(1).max(2048).optional(),
  })
  .strict();

/** POST /v1/zones (N-184) */
export const createZoneSchema = z
  .object({
    camera_id: uuid,
    name: z.string().trim().min(1).max(120),
    type: z.enum(['intrusion', 'loitering', 'counting', 'perimeter', 'exclusion']),
    // Polígono em coordenadas normalizadas 0..1 sobre o quadro da câmera.
    points: z
      .array(z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).strict())
      .min(3)
      .max(64),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'cor deve ser hexadecimal #RRGGBB')
      .optional(),
    is_active: z.boolean().optional(),
  })
  .strict();

/** PATCH /v1/zones/:id (N-184) */
export const updateZoneSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    type: z.enum(['intrusion', 'loitering', 'counting', 'perimeter', 'exclusion']).optional(),
    points: z
      .array(z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).strict())
      .min(3)
      .max(64)
      .optional(),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, 'cor deve ser hexadecimal #RRGGBB')
      .optional(),
    is_active: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nada para atualizar' });

/** POST /v1/people (N-178) */
export const createPersonSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    list_type: z.enum(['none', 'whitelist', 'blacklist', 'vip']).optional(),
    role: z.string().trim().max(120).optional(),
    department: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(2000).optional(),
    photo_url: z.string().url().max(2048).optional(),
    is_active: z.boolean().optional(),
  })
  .strict();

/** PATCH /v1/people/:id (N-178) */
export const updatePersonSchema = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    list_type: z.enum(['none', 'whitelist', 'blacklist', 'vip']).optional(),
    role: z.string().trim().max(120).optional(),
    department: z.string().trim().max(120).optional(),
    notes: z.string().trim().max(2000).optional(),
    photo_url: z.string().url().max(2048).optional(),
    is_active: z.boolean().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nada para atualizar' });

/** POST /v1/recognition/identify (N-438) */
export const identifyFaceSchema = z
  .object({
    image_base64: z.string().trim().min(32).max(10_000_000).optional(),
    image_url: z.string().url().max(2048).optional(),
    threshold: z.number().gt(0).lte(1).optional(),
    limit: z.number().int().min(1).max(20).optional(),
  })
  .strict()
  .refine((v) => Boolean(v.image_base64) !== Boolean(v.image_url), {
    message: 'informe exatamente um entre image_base64 e image_url',
  });

/**
 * POST /v1/recognition/compare (N-438)
 * Aceita os nomes do contrato REST (`image1_base64`/`image2_base64`) e os do
 * SDK (`image1`/`image2`), mas nunca os dois pares misturados.
 */
export const compareFacesApiSchema = z
  .object({
    image1_base64: z.string().trim().min(32).max(10_000_000).optional(),
    image2_base64: z.string().trim().min(32).max(10_000_000).optional(),
    image1: z.string().trim().min(32).max(10_000_000).optional(),
    image2: z.string().trim().min(32).max(10_000_000).optional(),
    threshold: z.number().gt(0).lte(1).optional(),
  })
  .strict()
  .refine((v) => Boolean(v.image1_base64) === Boolean(v.image2_base64), {
    message: 'image1_base64 e image2_base64 devem vir juntos',
  })
  .refine((v) => Boolean(v.image1) === Boolean(v.image2), {
    message: 'image1 e image2 devem vir juntos',
  })
  .refine((v) => Boolean(v.image1_base64) !== Boolean(v.image1), {
    message: 'use um par de imagens: base64 (contrato) ou image1/image2 (SDK)',
  });

export type ArmDisarmInput = z.infer<typeof armDisarmSchema>;
export type AcknowledgeAlertInput = z.infer<typeof acknowledgeAlertSchema>;
export type PanicInput = z.infer<typeof panicSchema>;
export type TriggerAlertInput = z.infer<typeof triggerAlertSchema>;
export type CreateCameraInput = z.infer<typeof createCameraSchema>;
export type UpdateCameraInput = z.infer<typeof updateCameraSchema>;
export type CreateRecordingInput = z.infer<typeof createRecordingSchema>;
export type CreateZoneInput = z.infer<typeof createZoneSchema>;
export type UpdateZoneInput = z.infer<typeof updateZoneSchema>;
export type CreatePersonInput = z.infer<typeof createPersonSchema>;
export type UpdatePersonInput = z.infer<typeof updatePersonSchema>;
export type IdentifyFaceInput = z.infer<typeof identifyFaceSchema>;
export type CompareFacesApiInput = z.infer<typeof compareFacesApiSchema>;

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
