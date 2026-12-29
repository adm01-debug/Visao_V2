import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  agentPairSchema,
  alertmanagerSilenceSchema,
  evidenceSealSchema,
  evidenceShareSchema,
  forgetUserMediaSchema,
  monitoringCenterTestEventSchema,
  resolveMediaUrlSchema,
  telegramConfigSchema,
  webhookTestSchema,
  wizardApplyCameraSetupSchema,
} from '../adminSchemas.ts';

const UUID = 'a1b2c3d4-0000-4000-8000-000000000000';
let exercitados = 0;

function caso(
  nome: string,
  schema: { safeParse: (v: unknown) => { success: boolean } },
  validos: unknown[],
  invalidos: unknown[]
) {
  validos.forEach((corpo, i) =>
    Deno.test(`${nome}: corpo válido ${i + 1} passa`, () => {
      const r = schema.safeParse(corpo);
      assert(r.success, `deveria aceitar: ${JSON.stringify(corpo)}`);
    })
  );
  invalidos.forEach((corpo, i) =>
    Deno.test(`${nome}: corpo inválido ${i + 1} é recusado`, () => {
      assertEquals(
        schema.safeParse(corpo).success,
        false,
        `deveria recusar: ${JSON.stringify(corpo)}`
      );
    })
  );
  exercitados++;
}

caso(
  'evidence-seal',
  evidenceSealSchema,
  [
    { action: 'seal', camera_id: UUID, segments: [] },
    { action: 'verify', export_id: 'exp-1' },
    { action: 'dossier', export_id: 'exp-1' },
  ],
  [
    { action: 'verify' },
    { action: 'dossier' },
    { action: 'seal' },
    { action: 'seal', camera_id: 'nao-e-uuid' },
    { action: 'apagar' },
  ]
);

caso(
  'evidence-share',
  evidenceShareSchema,
  [
    { export_id: 'exp-1', recipient_label: 'Advogado' },
    {
      action: 'create',
      export_id: 'exp-1',
      recipient_label: 'Perito',
      ttl_minutes: 60,
      max_uses: 3,
    },
    { action: 'redeem', token: 'abcdefgh12345678' },
    { action: 'revoke', link_id: UUID },
  ],
  [
    { action: 'create', recipient_label: 'Advogado' },
    { action: 'create', export_id: 'exp-1', recipient_label: 'X' },
    { action: 'create', export_id: 'exp-1', recipient_label: 'Advogado', ttl_minutes: 1 },
    { action: 'create', export_id: 'exp-1', recipient_label: 'Advogado', max_uses: 500 },
    { action: 'redeem' },
    { action: 'revoke', link_id: 'nao-e-uuid' },
    { action: 'inventar', export_id: 'exp-1' },
  ]
);

caso(
  'forget-user-media',
  forgetUserMediaSchema,
  [{ subject_user_id: UUID, reason: 'Pedido LGPD do titular' }],
  [
    { reason: 'Pedido LGPD do titular' },
    { subject_user_id: 'nao-e-uuid', reason: 'Pedido LGPD do titular' },
    { subject_user_id: UUID, reason: 'curto' },
    { subject_user_id: UUID, reason: 'Pedido LGPD do titular', batch_size: 501 },
  ]
);

caso(
  'resolve-media-url',
  resolveMediaUrlSchema,
  [{ asset_id: UUID }, { asset_id: UUID, restore_tier: 'Bulk' }],
  [{}, { asset_id: 'nao-e-uuid' }, { asset_id: UUID, restore_tier: 'Turbo' }]
);

caso(
  'wizard-apply-camera-setup',
  wizardApplyCameraSetupSchema,
  [
    { camera_id: UUID },
    { camera_id: UUID, zones: [{ nome: 'Portao' }], rules: [{ tipo: 'perimeter' }] },
  ],
  [{}, { camera_id: 'nao-e-uuid' }, { camera_id: UUID, zones: 'nao-e-lista' }]
);

caso(
  'agent-pair',
  agentPairSchema,
  [{ name: 'Portaria' }, { name: 'Portaria', network_cidr: '10.0.0.0/8' }],
  [{}, { name: '' }, { name: 'x'.repeat(81) }]
);

caso(
  'alertmanager-silence',
  alertmanagerSilenceSchema,
  [
    { matchers: [{ name: 'alertname', value: 'CameraOffline' }], comment: 'Manutencao' },
    {
      action: 'create',
      matchers: [{ name: 'alertname', value: 'X', isRegex: false }],
      durationMinutes: 60,
    },
    { action: 'from_alert', alertname: 'CameraOffline', labels: { camera: '1' } },
    { action: 'expire', id: 'abcd-1234', justification: 'resolvido' },
  ],
  [
    { matchers: [], comment: 'x' },
    { action: 'create', comment: 'sem matcher' },
    { action: 'expire', id: 'curto' },
    { action: 'expire', id: 'abcd-1234', justification: '' },
    { action: 'criar', matchers: [{ name: 'a', value: 'b' }] },
    { matchers: [{ name: 'alertname', value: 'X' }], durationMinutes: 0 },
  ]
);

caso(
  'telegram-config',
  telegramConfigSchema,
  [{ botToken: '123456789:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', chatId: '-100123', enabled: true }],
  [
    { botToken: 'token-invalido', enabled: true },
    { botToken: '123:curto', enabled: true },
    { botToken: '123456789:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', enabled: 'sim' },
  ]
);

caso(
  'webhook-test',
  webhookTestSchema,
  [{ url: 'https://exemplo.com/hook' }, { url: 'http://10.0.0.1/x', event: 'teste' }],
  [{}, { url: '' }, { url: 'ftp://exemplo.com/x' }]
);

caso(
  'monitoring-center-test-event',
  monitoringCenterTestEventSchema,
  [{ account_id: UUID, event_kind: 'alerta_teste' }],
  [
    { account_id: 'nao-e-uuid', event_kind: 'alerta_teste' },
    { account_id: UUID },
    { account_id: UUID, event_kind: '' },
  ]
);

Deno.test('todos os 10 schemas administrativos foram exercitados', () => {
  assertEquals(exercitados, 10);
});
