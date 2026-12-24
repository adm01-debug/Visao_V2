import { assertEquals } from 'https://deno.land/std@0.208.0/assert/mod.ts';
import {
  EVENTOS_DE_WEBHOOK,
  ehEventoDeWebhook,
  eventoDeCameraStatus,
  eventoDeGravacao,
  eventoDeReconhecimento,
  eventoDeZona,
  montarEnvelope,
} from '../webhookEvents.ts';
import { corpoDaNotificacao, webhooksDoUsuario } from '../webhookEventDispatch.ts';

Deno.test('catalogo cobre as seis familias de docs/WEBHOOKS.md', () => {
  const familias = new Set(EVENTOS_DE_WEBHOOK.map((e) => e.split('.')[0]));
  assertEquals([...familias].sort(), ['alert', 'camera', 'recognition', 'recording', 'zone']);
  assertEquals(EVENTOS_DE_WEBHOOK.length, 8);
});

Deno.test('ehEventoDeWebhook recusa nome fora do catalogo', () => {
  assertEquals(ehEventoDeWebhook('zone.violation'), true);
  assertEquals(ehEventoDeWebhook('zone.entered'), false);
  assertEquals(ehEventoDeWebhook(null), false);
});

Deno.test('envelope mantem o formato event/timestamp/data', () => {
  const envelope = montarEnvelope(
    'camera.status',
    { cameraId: 'c1' },
    {
      timestamp: '2026-12-06T10:00:00.000Z',
      alertId: 'a1',
    }
  );
  assertEquals(envelope.event, 'camera.status');
  assertEquals(envelope.timestamp, '2026-12-06T10:00:00.000Z');
  assertEquals(envelope.alertId, 'a1');
  assertEquals(envelope.data, { cameraId: 'c1' });
});

Deno.test('reconhecimento vira match/unknown conforme recognized', () => {
  const base = {
    logId: 'l1',
    cameraId: 'c1',
    personId: 'p1',
    confidence: 0.93,
    livenessScore: 0.88,
    spoofDetected: false,
    modelVersion: 'arcface-v2',
    occurredAt: '2026-12-06T10:00:00.000Z',
  };
  assertEquals(eventoDeReconhecimento({ ...base, recognized: true }).event, 'recognition.match');
  assertEquals(eventoDeReconhecimento({ ...base, recognized: false }).event, 'recognition.unknown');
});

Deno.test('zona, camera e gravacao usam o evento da familia certa', () => {
  assertEquals(
    eventoDeZona({
      zoneEventId: 'z1',
      zoneId: 'zone-1',
      eventType: 'zone_entry',
      detectedObjects: [],
      occurredAt: null,
    }).event,
    'zone.violation'
  );
  assertEquals(
    eventoDeCameraStatus({
      cameraId: 'c1',
      cameraName: null,
      status: 'camera_offline',
      occurredAt: null,
    }).event,
    'camera.status'
  );
  assertEquals(
    eventoDeGravacao('started', {
      recordingId: 'r1',
      cameraId: null,
      fileUrl: null,
      durationMs: null,
      occurredAt: null,
    }).event,
    'recording.started'
  );
  assertEquals(
    eventoDeGravacao('stopped', {
      recordingId: 'r1',
      cameraId: null,
      fileUrl: 'https://x/y.mp4',
      durationMs: 1000,
      occurredAt: null,
    }).event,
    'recording.stopped'
  );
});

Deno.test('webhooksDoUsuario ignora config desabilitada e canal sem webhook', async () => {
  const linhas = [
    { channels: ['webhook'], webhook_urls: ['https://a.example/h'], enabled: true },
    { channels: ['push'], webhook_urls: ['https://b.example/h'], enabled: true },
    { channels: ['webhook'], webhook_urls: ['https://c.example/h'], enabled: false },
    { channels: ['webhook'], webhook_urls: ['https://a.example/h'], enabled: true },
  ];
  const cliente = {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => Promise.resolve({ data: linhas, error: null }),
        }),
      }),
    }),
  };
  assertEquals(await webhooksDoUsuario(cliente, 'u1'), ['https://a.example/h']);
});

Deno.test('corpoDaNotificacao nao colide alertId entre eventos do mesmo alvo', () => {
  const a = corpoDaNotificacao({
    event: 'recognition.match',
    envelope: { data: { logId: 'l1' } },
    webhookUrls: ['https://a.example/h'],
  });
  const b = corpoDaNotificacao({
    event: 'recognition.unknown',
    envelope: { data: { logId: 'l1' } },
    webhookUrls: ['https://a.example/h'],
  });
  assertEquals(a.alertId !== b.alertId, true);
  assertEquals(a.channels, ['webhook']);
  assertEquals(a.event, 'recognition.match');
  assertEquals(a.payload, { logId: 'l1' });
});
