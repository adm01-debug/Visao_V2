/**
 * VISÃO — Schemas do corpo das edges de equipamento (E100)
 *
 * Camera, NVR e PTZ recebiam o JSON com cast (`as PtzPayload`) ou sem checagem
 * de tipo: comando mal formado atravessava até a câmera e só falhava lá. Aqui
 * cada edge ganha um schema com uuid, porta de 1 a 65535 e limites de texto.
 *
 * Mensagens de erro são as mesmas que o front já trata: `validateInput`
 * responde 400 com `error: "Validation failed"` + `details`. As chaves
 * `missing_fields`, `camera_id_obrigatorio`, `download_id obrigatório` etc.
 * continuam sendo decididas pela edge depois do schema, para não trocar o
 * contrato que a tela conhece.
 */
import { z } from './validation.ts';

const texto = (max: number, rotulo: string) =>
  z.string().trim().min(1, `${rotulo} obrigatório`).max(max, `${rotulo} muito longo`);

const porta = z
  .number()
  .int()
  .min(1, 'porta fora de 1..65535')
  .max(65535, 'porta fora de 1..65535');

const portaTexto = z
  .union([z.number(), z.string()])
  .transform((valor) => (typeof valor === 'string' ? Number(valor) : valor))
  .pipe(porta);

/** host/IP: sem espaços, `:` ou `/`, porque vira parte de uma URL. */
const host = z
  .string()
  .trim()
  .min(1, 'host obrigatório')
  .max(255, 'host muito longo')
  .regex(/^[a-zA-Z0-9._-]+$/, 'host inválido');

const relayAgentId = z.string().uuid('relay_agent_id deve ser uuid').nullable().optional();
const cameraId = z.string().uuid('camera_id deve ser uuid');

// ---------------------------------------------------------------------------
// camera-port-probe
// ---------------------------------------------------------------------------
export const cameraPortProbeSchema = z
  .object({
    host,
    ports: z.array(porta).max(64, 'no máximo 64 portas').optional(),
    timeout_ms: z.number().int().min(100).max(30_000).optional(),
    allow_private: z.boolean().optional(),
    run_from: z.enum(['cloud', 'local_agent']).optional(),
    relay_agent_id: relayAgentId,
  })
  .strict();

// ---------------------------------------------------------------------------
// camera-ptz-control
// ---------------------------------------------------------------------------
export const ptzCommands = [
  'pan_left',
  'pan_right',
  'tilt_up',
  'tilt_down',
  'zoom_in',
  'zoom_out',
  'focus_near',
  'focus_far',
  'iris_open',
  'iris_close',
  'stop',
  'preset_goto',
  'preset_set',
  'home',
] as const;

const numeroCurto = z.number().finite().min(-1_000).max(1_000);

export const cameraPtzControlSchema = z
  .object({
    camera_id: cameraId,
    command: z.enum(ptzCommands, { message: 'comando PTZ desconhecido' }),
    params: z
      .object({
        pan: numeroCurto.optional(),
        tilt: numeroCurto.optional(),
        zoom: numeroCurto.optional(),
        focus: numeroCurto.optional(),
        iris: numeroCurto.optional(),
        speed: numeroCurto.optional(),
        preset_number: z.number().int().min(0).max(255).optional(),
        preset_name: z.string().trim().max(120, 'preset_name muito longo').optional(),
      })
      .strict()
      .optional(),
    relay_agent_id: relayAgentId,
  })
  .strict();

// ---------------------------------------------------------------------------
// nvr-recording-download
// ---------------------------------------------------------------------------
const nvrCredenciais = z
  .object({
    host,
    http_port: portaTexto.optional(),
    username: texto(200, 'username'),
    password: z.string().min(1, 'password obrigatório').max(200, 'password muito longa'),
  })
  .strict();

const isoData = z.string().refine((valor) => !Number.isNaN(Date.parse(valor)), 'data inválida');

export const nvrRecordingDownloadSchema = z.discriminatedUnion(
  'action',
  [
    z
      .object({
        action: z.literal('list'),
        nvr_id: z.string().uuid().optional(),
        nvr: nvrCredenciais,
        download_id: z.string().uuid().optional(),
        channel: z.number().int().min(1).max(256).optional(),
        start_time: isoData.optional(),
        end_time: isoData.optional(),
      })
      .strict(),
    z
      .object({
        action: z.literal('download'),
        nvr_id: z.string().uuid().optional(),
        nvr: nvrCredenciais,
        download_id: z.string().uuid().optional(),
        channel: z.number().int().min(1).max(256).optional(),
        stream_type: z.enum(['main', 'sub']).optional(),
        start_time: isoData.optional(),
        end_time: isoData.optional(),
        remote_file_path: z.string().trim().max(1024, 'remote_file_path muito longo').optional(),
        max_attempts: z.number().int().min(1).max(10).optional(),
      })
      .strict(),
    z
      .object({
        action: z.literal('cancel'),
        download_id: z.string().uuid('download_id deve ser uuid'),
      })
      .strict(),
  ],
  { message: 'action deve ser list, download ou cancel' }
);

// ---------------------------------------------------------------------------
// nvr-recording-convert
// ---------------------------------------------------------------------------
export const nvrRecordingConvertSchema = z
  .object({
    action: z.string().trim().max(40).optional(),
    download_id: z.string().uuid('download_id deve ser uuid'),
  })
  .passthrough();

// ---------------------------------------------------------------------------
// onvif-autodiscover
// ---------------------------------------------------------------------------
export const onvifAutodiscoverSchema = z
  .object({
    host,
    ports: z.array(porta).max(64, 'no máximo 64 portas').optional(),
    username: texto(200, 'username'),
    password: z.string().min(1, 'password obrigatório').max(200, 'password muito longa'),
    allow_private: z.boolean().optional(),
    relay_agent_id: relayAgentId,
  })
  .strict();

// ---------------------------------------------------------------------------
// ptz-backends-test
// ---------------------------------------------------------------------------
export const ptzBackendsTestSchema = z
  .object({
    camera_id: cameraId,
    backends: z
      .array(z.enum(['onvif', 'hikvision', 'dahua', 'axis']))
      .max(4)
      .optional(),
    relay_agent_id: relayAgentId,
    profile_id: z.string().trim().max(200).nullable().optional(),
    source: z.enum(['backends_test', 'runtime', 'wizard']).optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// ptz-onvif-discover
// ---------------------------------------------------------------------------
export const ptzOnvifDiscoverSchema = z
  .object({
    camera_id: z.string().uuid('camera_id deve ser uuid').optional(),
    protocol: z.string().trim().max(40).optional(),
    import_presets: z.boolean().optional(),
    endpoint: z
      .string()
      .trim()
      .min(1, 'endpoint obrigatório')
      .max(255, 'endpoint muito longo')
      .regex(/^[a-zA-Z0-9.\-_:]+$/, 'endpoint inválido'),
    port: portaTexto.optional(),
    channel: z.number().int().min(1).max(256).optional(),
    username: texto(200, 'username'),
    // A tela de câmera já cadastrada manda a senha cifrada, que passa de 200 caracteres.
    password: z.string().min(1, 'password obrigatório').max(2000, 'password muito longa'),
  })
  .strict();

// ---------------------------------------------------------------------------
// ptz-presets-import
// ---------------------------------------------------------------------------
export const ptzPresetsImportSchema = z
  .object({
    camera_id: cameraId,
    mode: z.enum(['list', 'import']).optional(),
    selections: z
      .array(
        z
          .object({
            token: texto(500, 'token'),
            name: texto(200, 'name'),
            preset_number: z.number().int().min(0).max(255).optional(),
          })
          .strict()
      )
      .max(256, 'no máximo 256 presets')
      .optional(),
  })
  .strict();

// ---------------------------------------------------------------------------
// rtsp-preview
// ---------------------------------------------------------------------------
export const rtspPreviewSchema = z
  .object({
    action: z.enum(['start', 'extend', 'stop'], { message: 'action inválida' }),
    rtspUrl: z
      .string()
      .trim()
      .max(2048, 'rtspUrl muito longa')
      .refine((valor) => valor === '' || /^rtsps?:\/\//i.test(valor), 'rtspUrl deve ser rtsp://')
      .optional(),
    camera_id: z.string().uuid('camera_id deve ser uuid').or(z.literal('')).optional(),
    sessionId: z.string().trim().max(200).optional(),
    seconds: z.number().int().min(1).max(600).optional(),
  })
  .passthrough();
