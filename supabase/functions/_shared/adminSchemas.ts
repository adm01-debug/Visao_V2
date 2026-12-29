// @ts-nocheck
/**
 * Schemas do corpo das edges de midia, evidencia e administracao (E101).
 *
 * Cada schema devolve o corpo tipado com os valores ja normalizados (trim,
 * default). As edges continuam donas das regras de negocio e dos codigos de
 * erro que as telas tratam; aqui so se garante que o formato minimo confere.
 */
import { z } from './validation.ts';

const texto = (min: number, max: number, msg: string) =>
  z.string({ required_error: msg, invalid_type_error: msg }).trim().min(min, msg).max(max, msg);

const uuid = (msg: string) => z.string({ required_error: msg, invalid_type_error: msg }).uuid(msg);

const inteiro = (min: number, max: number, msg: string) =>
  z.number({ invalid_type_error: msg }).int(msg).min(min, msg).max(max, msg);

/* ---------------- evidence-seal ---------------- */

// O veredito do selo e derivado pelo servidor: aqui so se confere o formato
// minimo. As regras de `seal` ficam em admitSealRequest (regra unica).
export const evidenceSealSchema = z
  .object({
    action: z.enum(['seal', 'verify', 'dossier']).default('seal'),
    camera_id: uuid('invalid_camera_id').optional(),
    export_id: z.string().trim().min(1, 'invalid_export_id').optional(),
  })
  .passthrough()
  .refine((v) => v.action !== 'seal' || Boolean(v.camera_id), {
    message: 'invalid_camera_id',
    path: ['camera_id'],
  })
  .refine((v) => v.action === 'seal' || Boolean(v.export_id), {
    message: 'invalid_export_id',
    path: ['export_id'],
  });

/* ---------------- evidence-share ---------------- */

export const evidenceShareSchema = z.preprocess(
  (v) =>
    v && typeof v === 'object' && !('action' in (v as Record<string, unknown>))
      ? { ...(v as object), action: 'create' }
      : v,
  z.discriminatedUnion('action', [
    z.object({
      action: z.literal('create'),
      export_id: z
        .string({ required_error: 'export_id e obrigatorio' })
        .trim()
        .min(1, 'export_id e obrigatorio'),
      recipient_label: texto(2, 120, 'Informe quem vai receber o link (2 a 120 caracteres).'),
      purpose: z.string().trim().max(500).nullish(),
      ttl_minutes: inteiro(5, 10080, 'Prazo do link: de 5 minutos a 7 dias.').default(1440),
      max_uses: inteiro(1, 100, 'Acessos permitidos: de 1 a 100.').default(1),
    }),
    z.object({ action: z.literal('redeem'), token: texto(8, 500, 'Link invalido.') }),
    z.object({ action: z.literal('revoke'), link_id: uuid('Link invalido.') }),
  ])
);

/* ---------------- forget-user-media ---------------- */

export const forgetUserMediaSchema = z.object({
  subject_user_id: uuid('Titular invalido.'),
  reason: texto(8, 500, 'Motivo do esquecimento precisa de ao menos 8 caracteres.'),
  dry_run: z.boolean().default(false),
  batch_size: inteiro(1, 500, 'Tamanho do lote: de 1 a 500.').default(200),
});

/* ---------------- resolve-media-url ---------------- */

export const resolveMediaUrlSchema = z.object({
  asset_id: uuid('Informe o arquivo de midia.'),
  restore_tier: z.enum(['Bulk', 'Expedited']).optional(),
});

/* ---------------- wizard-apply-camera-setup ---------------- */

export const wizardApplyCameraSetupSchema = z.object({
  camera_id: uuid('Selecione a camera.'),
  zones: z.array(z.record(z.unknown())).max(200, 'Maximo de 200 zonas por vez.').default([]),
  rules: z.array(z.record(z.unknown())).max(200, 'Maximo de 200 regras por vez.').default([]),
});

/* ---------------- agent-pair ---------------- */

export const agentPairSchema = z.object({
  name: texto(1, 80, 'Nome do agente: de 1 a 80 caracteres.'),
  network_cidr: z.string().trim().max(64).nullish(),
});

/* ---------------- alertmanager-silence ---------------- */

const matcherSchema = z.object({
  name: texto(1, 128, 'Nome do matcher invalido.'),
  value: z
    .string({ required_error: 'Valor do matcher e obrigatorio' })
    .trim()
    .max(512)
    .optional()
    .default(''),
  isRegex: z.boolean().optional(),
  isEqual: z.boolean().optional(),
});

const silencioBase = {
  durationMinutes: inteiro(1, 525600, 'Duracao do silencio em minutos.').optional(),
  comment: z.string().trim().max(500).optional(),
  justification: z.string().trim().max(500).optional(),
};

export const alertmanagerSilenceSchema = z.preprocess(
  (v) =>
    v && typeof v === 'object' && !('action' in (v as Record<string, unknown>))
      ? { ...(v as object), action: 'create' }
      : v,
  z.discriminatedUnion('action', [
    z.object({
      action: z.literal('create'),
      matchers: z
        .array(matcherSchema, {
          required_error: 'matchers_required',
          invalid_type_error: 'matchers_required',
        })
        .min(1, 'matchers_required')
        .max(20, 'too_many_matchers'),
      ...silencioBase,
    }),
    z.object({
      action: z.literal('from_alert'),
      alertname: z.string().trim().max(128).optional(),
      labels: z.record(z.string()).optional(),
      ...silencioBase,
    }),
    z.object({
      action: z.literal('expire'),
      id: z
        .string()
        .trim()
        .regex(/^[a-zA-Z0-9-]{8,64}$/, 'invalid_silence_id'),
      justification: z.string().trim().min(5, 'justification_required').max(500),
    }),
  ])
);

/* ---------------- telegram-config ---------------- */

export const telegramConfigSchema = z.object({
  botToken: z
    .string({ invalid_type_error: 'Token do bot invalido.' })
    .trim()
    .regex(/^\d{5,}:[A-Za-z0-9_-]{20,}$/, 'Token do bot invalido.')
    .optional(),
  chatId: z.string().trim().max(64).optional(),
  enabled: z.boolean().default(false),
  alertTypes: z.array(z.string().trim().min(1).max(64)).max(50).optional(),
  sendPhotos: z.boolean().optional(),
});

/* ---------------- webhook-test ---------------- */

export const webhookTestSchema = z.object({
  url: texto(1, 2000, 'url e obrigatoria').refine(
    (v) => /^https?:\/\//i.test(v),
    'url deve comecar com http:// ou https://'
  ),
  event: z.string().trim().max(64).default('ping'),
});

/* ---------------- monitoring-center-test-event ---------------- */

export const monitoringCenterTestEventSchema = z.object({
  account_id: uuid('account_id_and_event_kind_required'),
  event_kind: texto(1, 64, 'account_id_and_event_kind_required'),
  payload: z.unknown().optional(),
});

export type EvidenceSealInput = z.infer<typeof evidenceSealSchema>;
export type EvidenceShareInput = z.infer<typeof evidenceShareSchema>;
export type ForgetUserMediaInput = z.infer<typeof forgetUserMediaSchema>;
export type ResolveMediaUrlInput = z.infer<typeof resolveMediaUrlSchema>;
export type WizardApplyCameraSetupInput = z.infer<typeof wizardApplyCameraSetupSchema>;
export type AgentPairInput = z.infer<typeof agentPairSchema>;
export type AlertmanagerSilenceInput = z.infer<typeof alertmanagerSilenceSchema>;
export type TelegramConfigInput = z.infer<typeof telegramConfigSchema>;
export type WebhookTestInput = z.infer<typeof webhookTestSchema>;
export type MonitoringCenterTestEventInput = z.infer<typeof monitoringCenterTestEventSchema>;
