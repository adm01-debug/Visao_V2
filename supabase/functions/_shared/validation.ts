/**
 * Shared Zod validation schemas for Edge Functions
 * Centralized input validation for security hardening
 */

import { z } from 'https://deno.land/x/zod@v3.23.8/mod.ts';

export { z };

// ==========================================
// Common schemas
// ==========================================

export const uuidSchema = z.string().uuid();

/**
 * Schema para arquivos de imagem base64 com validação de assinatura (magic bytes)
 */
export const imageBase64Schema = z
  .string()
  .min(10)
  .max(10_000_000)
  .refine(
    (val) => {
      // Remove prefix data:image/...;base64, se existir para validar o conteúdo
      const pureBase64 = val.includes(',') ? val.split(',')[1] : val;
      if (!pureBase64) return false;

      // Verifica assinaturas comuns de imagem em base64
      const prefix = pureBase64.substring(0, 15);
      return prefix.includes('/9j/') || prefix.includes('iVBORw') || prefix.includes('UklGR');
    },
    {
      message: 'Assinatura de imagem inválida. Apenas JPEG, PNG e WebP são permitidos.',
    }
  );

// ==========================================
// analyze-image
// ==========================================

export const analyzeImageSchema = z
  .object({
    imageUrl: z.string().url().optional(),
    imageBase64: imageBase64Schema.optional(),
    analysisType: z.enum(['security', 'productivity', 'safety']).default('security'),
    prompt: z.string().max(4000).optional(),
  })
  .refine((data) => data.imageUrl || data.imageBase64, {
    message: 'Either imageUrl or imageBase64 is required',
  });

// ==========================================
// analyze-license-plate
// ==========================================

export const analyzeLicensePlateSchema = z.object({
  image: imageBase64Schema,
});

// ==========================================
// detect-faces
// ==========================================

export const detectFacesSchema = z.object({
  imageBase64: imageBase64Schema,
  minConfidence: z.number().min(0).max(1).default(0.5),
  maxFaces: z.number().int().min(1).max(50).default(10),
  returnLandmarks: z.boolean().default(false),
});

// ==========================================
// compare-faces
// ==========================================

export const compareFacesSchema = z.object({
  sourceImage: imageBase64Schema,
  targetImage: imageBase64Schema,
  threshold: z.number().min(0).max(1).default(0.6),
});

// ==========================================
// detect-behavior
// ==========================================

export const detectBehaviorSchema = z
  .object({
    imageUrl: z.string().url().optional(),
    imageBase64: imageBase64Schema.optional(),
    cameraId: z.string().uuid().optional(),
    cameraName: z.string().max(255).optional(),
  })
  .refine((data) => data.imageUrl || data.imageBase64, {
    message: 'Either imageUrl or imageBase64 is required',
  });

// ==========================================
// generate-face-encoding
// ==========================================

export const generateFaceEncodingSchema = z.object({
  imageBase64: imageBase64Schema,
  personId: z.string().uuid().optional(),
});

// ==========================================
// send-telegram
// ==========================================

export const testContextSchema = z
  .object({
    userId: z.string().uuid().optional(),
    cameraId: z.string().uuid().optional(),
    ruleId: z.string().uuid().optional(),
  })
  .optional();

export const sendTelegramSchema = z.object({
  /**
   * E056 — vazio = usar o token guardado no vault do usuário logado.
   * E037 — só o servidor (service_role) informa bot/chat id; chamada com JWT
   * resolve os dois em `telegram_credential_para_envio`, por isso chatId é opcional.
   */
  botToken: z.string().min(10).optional(),
  chatId: z.string().min(1).optional(),
  message: z.string().min(1).max(4096, 'Message too long'),
  parseMode: z.enum(['HTML', 'Markdown']).default('HTML'),
  photo: z.string().optional(),
  testContext: testContextSchema,
});

// ==========================================
// send-alert-notification
// ==========================================

export const sendAlertNotificationSchema = z.object({
  // N-185: qual evento de webhook este envio representa. Ausente = alert.created,
  // o comportamento historico — chamadores antigos seguem validos.
  event: z
    .enum([
      'alert.created',
      'alert.acknowledged',
      'recognition.match',
      'recognition.unknown',
      'zone.violation',
      'camera.status',
      'recording.started',
      'recording.stopped',
    ])
    .optional(),
  // Carga especifica do evento (ex.: dados do reconhecimento, da zona, da camera).
  // Vai no webhook como `data` e nao vaza para e-mail/telegram/whatsapp.
  payload: z.record(z.unknown()).optional(),
  alertId: z.string().min(1, 'alertId is required'),
  // E055: dono do alerta, para a edge buscar o Telegram dele no vault quando
  // o corpo nao traz bot/chat (caso das regras e da saude de camera). So e
  // aceito quando quem chama e o servidor; com JWT de usuario a edge ignora
  // este campo e usa o dono do proprio token.
  userId: z.string().uuid().optional(),
  type: z.string().min(1),
  severity: z.enum(['low', 'medium', 'high', 'critical']),
  message: z.string().min(1).max(2000),
  cameraName: z.string().min(1).max(255),
  timestamp: z.string(),
  snapshotUrl: z.string().url().optional(),
  channels: z.array(z.enum(['email', 'telegram', 'whatsapp', 'sms', 'webhook', 'push'])).min(1),
  recipients: z
    .object({
      emails: z.array(z.string().email()).optional(),
      phones: z.array(z.string()).optional(),
      webhookUrls: z.array(z.string().url()).optional(),
    })
    .optional(),
  telegram: z
    .object({
      botToken: z.string().min(10),
      chatId: z.string().min(1),
    })
    .optional(),
  testContext: testContextSchema,
});

// ==========================================
// process-automation-rules
// ==========================================

const pointSchema = z.object({ x: z.number(), y: z.number() });
const boundingBoxSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().positive(),
  height: z.number().positive(),
});

export const processAutomationRulesSchema = z.object({
  alert: z.object({
    id: z.string().min(1),
    type: z.string(),
    severity: z.string(),
    message: z.string(),
    camera_id: z.string().nullable(),
    camera_name: z.string(),
    timestamp: z.string(),
    user_id: z.string().uuid(),
  }),
  detection: z
    .object({
      bounding_box: boundingBoxSchema.nullish(),
      point: pointSchema.nullish(),
    })
    .nullish(),
  testContext: testContextSchema,
});

// ==========================================
// admin-users (POST body)
// ==========================================

export const adminUsersUpdateRoleSchema = z.object({
  user_id: z.string().uuid('user_id must be a valid UUID'),
  new_role: z.enum(['admin', 'manager', 'operator', 'viewer']),
});

export const adminUsersInviteSchema = z.object({
  action: z.literal('invite'),
  email: z.string().trim().toLowerCase().email('E-mail inválido').max(255),
  full_name: z.string().trim().max(100).optional(),
  role: z.enum(['admin', 'manager', 'operator', 'viewer']),
});

export const adminUsersNewLinkSchema = z.object({
  action: z.literal('new_link'),
  user_id: z.string().uuid('user_id must be a valid UUID'),
});

export const adminUsersUnblockSchema = z.object({
  action: z.literal('unblock'),
  user_id: z.string().uuid('user_id must be a valid UUID'),
});

// ==========================================
// Validation helper
// ==========================================

export function validateInput<T>(
  schema: z.ZodSchema<T>,
  data: unknown,
  corsHeaders: Record<string, string>
): { success: true; data: T } | { success: false; response: Response } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const errors = result.error.flatten();
  const messages = [
    ...Object.entries(errors.fieldErrors).map(([k, v]) => `${k}: ${(v as string[]).join(', ')}`),
    ...errors.formErrors,
  ];
  return {
    success: false,
    response: new Response(JSON.stringify({ error: 'Validation failed', details: messages }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    }),
  };
}
