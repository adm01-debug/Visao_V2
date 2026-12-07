import { assertEquals, assert } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  createCameraSchema,
  createPersonSchema,
  createRecordingSchema,
  createZoneSchema,
  parseBody,
  triggerAlertSchema,
  updateCameraSchema,
  updatePersonSchema,
  updateZoneSchema,
} from '../publicApiSchemas.ts';

Deno.test('trigger-alert: aceita camera_id + defaults', () => {
  const raw = { camera_id: '11111111-1111-1111-1111-111111111111', message: 'Intruso no portão' };
  const r = parseBody(triggerAlertSchema, raw);
  assert(!('error' in r));
  if ('error' in r) return;
  assertEquals(r.data.type, 'security');
  assertEquals(r.data.severity, 'medium');
  assertEquals(r.data.camera_id, raw.camera_id);
});

Deno.test('trigger-alert: aceita camera_name sem camera_id', () => {
  const r = parseBody(triggerAlertSchema, { camera_name: 'Portaria', message: 'Teste' });
  assert(!('error' in r));
});

Deno.test('trigger-alert: recusa sem camera_id nem camera_name', () => {
  const r = parseBody(triggerAlertSchema, { message: 'Teste' });
  assert('error' in r);
});

Deno.test('trigger-alert: recusa message vazio', () => {
  const r = parseBody(triggerAlertSchema, {
    camera_name: 'Portaria',
    message: '   ',
  });
  assert('error' in r);
});

Deno.test('trigger-alert: recusa type/severity fora do enum do banco', () => {
  const base = { camera_name: 'Portaria', message: 'Teste' };
  assert('error' in parseBody(triggerAlertSchema, { ...base, type: 'inventado' }));
  assert('error' in parseBody(triggerAlertSchema, { ...base, severity: 'urgentissimo' }));
});

Deno.test('trigger-alert: recusa campo desconhecido (strict)', () => {
  const r = parseBody(triggerAlertSchema, {
    camera_name: 'Portaria',
    message: 'Teste',
    payload_extra: 1,
  });
  assert('error' in r);
});

const CID = '11111111-1111-1111-1111-111111111111';
const triangulo = [
  { x: 0.1, y: 0.1 },
  { x: 0.9, y: 0.1 },
  { x: 0.5, y: 0.9 },
];

Deno.test('camera: create aceita nome e local, recusa coordenada fora do globo', () => {
  assert(!('error' in parseBody(createCameraSchema, { name: 'Portaria', location: 'Bloco A' })));
  assert('error' in parseBody(createCameraSchema, { name: 'Portaria' }));
  assert(
    'error' in parseBody(createCameraSchema, { name: 'Portaria', location: 'A', latitude: 120 })
  );
});

Deno.test('camera: update recusa corpo vazio (PATCH sem nada a fazer)', () => {
  assert('error' in parseBody(updateCameraSchema, {}));
  const r = parseBody(updateCameraSchema, { name: 'Portaria 2', version: 3 });
  assert(!('error' in r));
});

Deno.test('zona: exige ao menos 3 pontos dentro de 0..1', () => {
  const base = { camera_id: CID, name: 'Perímetro', type: 'perimeter' };
  assert(!('error' in parseBody(createZoneSchema, { ...base, points: triangulo })));
  assert('error' in parseBody(createZoneSchema, { ...base, points: triangulo.slice(0, 2) }));
  assert(
    'error' in
      parseBody(createZoneSchema, {
        ...base,
        points: [...triangulo, { x: 1.5, y: 0.2 }],
      })
  );
});

Deno.test('zona: recusa type fora do enum e cor fora do hexadecimal', () => {
  const base = { camera_id: CID, name: 'Z', points: triangulo };
  assert('error' in parseBody(createZoneSchema, { ...base, type: 'inventado' }));
  assert('error' in parseBody(createZoneSchema, { ...base, type: 'intrusion', color: 'vermelho' }));
  assert('error' in parseBody(updateZoneSchema, {}));
});

Deno.test('gravacao: exige inicio e fim com fuso', () => {
  const base = { camera_id: CID, file_url: 'recordings/2026/12/a.mp4' };
  const ok = parseBody(createRecordingSchema, {
    ...base,
    start_time: '2026-12-13T10:00:00Z',
    end_time: '2026-12-13T10:05:00Z',
  });
  assert(!('error' in ok));
  assert(
    'error' in
      parseBody(createRecordingSchema, {
        ...base,
        start_time: '2026-12-13',
        end_time: '2026-12-13T10:05:00Z',
      })
  );
});

Deno.test('pessoa: aceita cadastro minimo e list_type do CHECK da tabela', () => {
  const r = parseBody(createPersonSchema, { name: 'João Silva' });
  assert(!('error' in r));
  if ('error' in r) return;
  assertEquals(r.data.name, 'João Silva');
  assert(
    !(
      'error' in
      parseBody(createPersonSchema, { name: 'Ana', list_type: 'blacklist', is_active: false })
    )
  );
});

Deno.test('pessoa: recusa list_type fora do CHECK, dado biometrico e corpo vazio', () => {
  // O CHECK de `registered_persons.list_type` so aceita none/whitelist/blacklist/vip.
  assert('error' in parseBody(createPersonSchema, { name: 'X', list_type: 'employees' }));
  // face_encoding nunca entra pela API.
  assert('error' in parseBody(createPersonSchema, { name: 'X', face_encoding: [0.1, 0.2] }));
  assert('error' in parseBody(createPersonSchema, { name: '   ' }));
  assert('error' in parseBody(updatePersonSchema, {}));
  assert(!('error' in parseBody(updatePersonSchema, { role: 'Operador' })));
});
