import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  cameraPortProbeSchema,
  cameraPtzControlSchema,
  nvrRecordingConvertSchema,
  nvrRecordingDownloadSchema,
  onvifAutodiscoverSchema,
  ptzBackendsTestSchema,
  ptzOnvifDiscoverSchema,
  ptzPresetsImportSchema,
  rtspPreviewSchema,
} from '../equipmentSchemas.ts';

const CAMERA = 'a1b2c3d4-0000-4000-8000-000000000000';
const AGENTE = 'b1b2c3d4-0000-4000-8000-000000000000';

const nvr = {
  host: '192.168.1.50',
  http_port: 80,
  username: 'admin',
  password: 'segredo',
};

/** Cada caso: schema, corpo válido e uma mutação que precisa ser recusada. */
const casos: { nome: string; schema: { safeParse: (v: unknown) => { success: boolean } } }[] = [];

function caso(
  nome: string,
  schema: { safeParse: (v: unknown) => { success: boolean } },
  valido: unknown,
  invalidos: unknown[]
) {
  Deno.test(`${nome}: corpo válido passa`, () => {
    const r = schema.safeParse(valido);
    assert(r.success, `deveria aceitar: ${JSON.stringify(valido)}`);
  });
  invalidos.forEach((corpo, i) => {
    Deno.test(`${nome}: corpo inválido ${i + 1} é recusado`, () => {
      const r = schema.safeParse(corpo);
      assertEquals(r.success, false, `deveria recusar: ${JSON.stringify(corpo)}`);
    });
  });
  casos.push({ nome, schema });
}

caso('camera-port-probe', cameraPortProbeSchema, { host: '192.168.0.10', ports: [80, 554] }, [
  { ports: [80] }, // sem host
  { host: '192.168.0.10', ports: [0] }, // porta abaixo de 1
  { host: '192.168.0.10', ports: [70000] }, // porta acima de 65535
  { host: 'http://192.168.0.10' }, // host com esquema nao passa
  { host: '192.168.0.10', timeout_ms: 10 }, // timeout curto demais
  { host: '192.168.0.10', relay_agent_id: 'nao-e-uuid' },
]);

caso(
  'camera-ptz-control',
  cameraPtzControlSchema,
  {
    camera_id: CAMERA,
    command: 'pan_left',
    params: { speed: 0.5, preset_number: 3 },
    relay_agent_id: AGENTE,
  },
  [
    { camera_id: 'nao-e-uuid', command: 'pan_left' },
    { camera_id: CAMERA, command: 'comando_inexistente' },
    { camera_id: CAMERA, command: 'preset_goto', params: { preset_number: 999 } },
    { camera_id: CAMERA, command: 'pan_left', params: { pan: Number.POSITIVE_INFINITY } },
  ]
);

caso(
  'nvr-recording-download',
  nvrRecordingDownloadSchema,
  { action: 'list', nvr_id: CAMERA, nvr, channel: 1 },
  [
    { action: 'list' }, // sem nvr
    { action: 'list', nvr: { ...nvr, http_port: 0 } },
    { action: 'list', nvr: { ...nvr, password: '' } },
    { action: 'cancel' }, // sem download_id
    { action: 'cancel', download_id: 'nao-e-uuid' },
    { action: 'apagar', nvr }, // acao desconhecida
    { action: 'list', nvr, start_time: 'ontem' },
  ]
);

caso(
  'nvr-recording-convert',
  nvrRecordingConvertSchema,
  { action: 'convert', download_id: CAMERA },
  [{ action: 'convert' }, { download_id: 'nao-e-uuid' }]
);

caso(
  'onvif-autodiscover',
  onvifAutodiscoverSchema,
  { host: '192.168.0.20', username: 'admin', password: 'x', ports: [80] },
  [
    { host: '192.168.0.20', username: 'admin' }, // sem senha
    { host: '192.168.0.20', password: 'x' }, // sem usuario
    { host: '192.168.0.20', username: 'admin', password: 'x', ports: [0] },
  ]
);

caso(
  'ptz-backends-test',
  ptzBackendsTestSchema,
  { camera_id: CAMERA, backends: ['onvif', 'dahua'], source: 'wizard' },
  [
    { backends: ['onvif'] },
    { camera_id: CAMERA, backends: ['intelbras'] },
    { camera_id: 'nao-e-uuid' },
  ]
);

caso(
  'ptz-onvif-discover',
  ptzOnvifDiscoverSchema,
  { endpoint: '192.168.0.30', port: 80, username: 'admin', password: 'x' },
  [
    { endpoint: '192.168.0.30', username: 'admin' }, // sem senha
    { endpoint: 'http://192.168.0.30', username: 'admin', password: 'x' },
    { endpoint: '192.168.0.30', port: 0, username: 'admin', password: 'x' },
    { endpoint: '192.168.0.30', username: 'admin', password: 'x', camera_id: 'nao-e-uuid' },
  ]
);

caso(
  'ptz-presets-import',
  ptzPresetsImportSchema,
  { camera_id: CAMERA, mode: 'import', selections: [{ token: 't1', name: 'Portao' }] },
  [
    { mode: 'list' },
    { camera_id: CAMERA, mode: 'apagar' },
    { camera_id: CAMERA, selections: [{ name: 'sem token' }] },
    { camera_id: CAMERA, selections: [{ token: 't1', name: 'x', preset_number: 999 }] },
  ]
);

caso('rtsp-preview', rtspPreviewSchema, { action: 'start', camera_id: CAMERA }, [
  { action: 'iniciar' },
  { action: 'start', rtspUrl: 'http://x/y' },
  { action: 'start', camera_id: 'nao-e-uuid' },
  { action: 'extend', sessionId: 's1', seconds: 9999 },
]);

Deno.test('todos os 9 schemas de equipamento foram exercitados', () => {
  assertEquals(casos.length, 9);
});
