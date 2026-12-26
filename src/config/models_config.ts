/**
 * VISÃO - Configuração de Modelos face-api.js
 *
 * Os modelos saem do próprio site (`/models`), servidos de `public/models`.
 * Antes vinham de uma CDN pública de terceiro: se ela caísse, mudasse o
 * arquivo ou bloqueasse o acesso, o reconhecimento facial parava sem aviso.
 *
 * Os 3 modelos usados pela tela de rosto somam ~7 MB e estão versionados com
 * SHA-256 conferido em `public/models/README.md` (E154 / D24).
 *
 * Para voltar à CDN, troque `source` para 'cdn' — a URL continua aqui.
 */

export type ModelSource = 'cdn' | 'local';

export const MODEL_CONFIG = {
  // Fonte dos modelos: 'local' (padrão, sem terceiro) ou 'cdn'
  source: 'local' as ModelSource,

  // URLs das fontes
  urls: {
    cdn: 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights',
    local: '/models',
  },

  // Modelos disponíveis
  models: {
    ssdMobilenetv1: {
      name: 'SSD MobileNet v1',
      description: 'Detector de faces principal (alta precisão)',
      size: '5.4 MB',
    },
    tinyFaceDetector: {
      name: 'Tiny Face Detector',
      description: 'Detector rápido para tempo real',
      size: '190 KB',
    },
    faceLandmark68Net: {
      name: 'Face Landmark 68',
      description: '68 pontos de referência facial',
      size: '350 KB',
    },
    faceRecognitionNet: {
      name: 'Face Recognition',
      description: 'Extração de face descriptors (128D)',
      size: '6.2 MB',
    },
    faceExpressionNet: {
      name: 'Face Expression',
      description: 'Detecção de expressões (7 classes)',
      size: '310 KB',
    },
    ageGenderNet: {
      name: 'Age Gender',
      description: 'Estimativa de idade e gênero',
      size: '420 KB',
    },
  },
};

/**
 * Nomes de arquivo (sem sufixo) dos 3 modelos que a tela de rosto carrega:
 * detector, landmarks e descriptor. É o que precisa existir em `public/models`
 * — o teste `models_config.test.ts` confere cada manifesto e os shards que ele
 * cita, então um arquivo faltando não passa despercebido.
 */
export const MODELOS_LOCAIS = [
  'tiny_face_detector_model',
  'face_landmark_68_model',
  'face_recognition_model',
] as const;

export function getModelUrl(): string {
  return MODEL_CONFIG.urls[MODEL_CONFIG.source];
}

export function getTotalModelSize(): string {
  return '~13 MB';
}
