/**
 * Onda 215 — Backend de detecção de rostos para o pipeline ao vivo.
 *
 * A Onda 214 entregou o adaptador (`createFaceRun` → `buildProcessorRegistry`)
 * e a Onda 213 ligou o ciclo ao React. Falta a metade de baixo: um
 * `FaceBackend` que fale com quem realmente detecta rostos no sistema.
 *
 * DECISÕES
 *  B1 — Reaproveita a edge `detect-faces` (já em produção, usada pela busca
 *       facial). Não criamos caminho novo de detecção.
 *  B2 — Frame ausente ou sem pixels não vira `[]`: levanta
 *       `BackendUnavailableError`, que o adaptador (A1 da Onda 214) converte em
 *       `failed`. Cena vazia faria a escada de quarentena acreditar em saúde.
 *  B3 — Resposta malformada é falha declarada, nunca lista vazia silenciosa.
 *  B4 — O backend não registra nada em console e não guarda imagem: o frame
 *       morre no envio.
 */

import { supabase } from '@/integrations/supabase/client';
import { motivoDeErroDeEdge } from '@/lib/edgeErrorReason';
import {
  BackendUnavailableError,
  type Box,
  type FaceBackend,
  type FaceDetection,
  type FramePayload,
} from './processors/backends';

export interface FaceDetectionPayload {
  readonly box?: { x?: number; y?: number; w?: number; h?: number };
  readonly boundingBox?: {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  };
  readonly score?: number;
  readonly confidence?: number;
  readonly face_id?: string;
  readonly id?: string;
  readonly embedding?: readonly number[];
  readonly anti_spoof_passed?: boolean | null;
}

/** Extrai o Base64 de um frame. O `image` é opaco por contrato (Onda 214). */
function base64DoFrame(frame: FramePayload): string | null {
  const image: unknown = frame.image;
  if (typeof image === 'string' && image.length > 0) {
    const virgula = image.indexOf(',');
    return image.startsWith('data:') && virgula > 0 ? image.slice(virgula + 1) : image;
  }
  return null;
}

/** Normaliza coordenadas de canto para o envelope `Box` (x,y,w,h em [0,1]). */
function normalizarBox(face: FaceDetectionPayload, indice: number): Box {
  /* A edge devolve `boundingBox` com `width`/`height`; aceitamos o formato
   * curto (`box` com `w`/`h`) para não quebrar se o provedor mudar. */
  const bruto = face.box ?? face.boundingBox;
  const x = Number(bruto?.x ?? 0);
  const y = Number(bruto?.y ?? 0);
  const w = Number(
    (bruto as { w?: number; width?: number } | undefined)?.w ??
      (bruto as { width?: number } | undefined)?.width ??
      0
  );
  const h = Number(
    (bruto as { h?: number; height?: number } | undefined)?.h ??
      (bruto as { height?: number } | undefined)?.height ??
      0
  );
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) {
    throw new BackendUnavailableError(
      'detect-faces',
      `detect-faces devolveu caixa inválida (face ${indice})`
    );
  }
  return { x, y, w, h };
}

/** Converte a resposta da edge no envelope tipado do contrato. */
export function interpretarDeteccoes(bruto: unknown): FaceDetection[] {
  const registro = (bruto ?? {}) as { faces?: unknown; detections?: unknown };
  const lista = registro.faces ?? registro.detections ?? [];
  if (!Array.isArray(lista)) {
    throw new BackendUnavailableError(
      'detect-faces',
      'detect-faces devolveu corpo sem lista de faces'
    );
  }
  return lista.map((item, indice) => {
    const face = item as FaceDetectionPayload;
    const score = Number(face.score ?? face.confidence ?? 0);
    if (!Number.isFinite(score)) {
      throw new BackendUnavailableError(
        'detect-faces',
        `detect-faces devolveu score inválido (face ${indice})`
      );
    }
    const deteccao: FaceDetection = {
      id: face.face_id ?? face.id ?? `face-${indice}`,
      box: normalizarBox(face, indice),
      score,
      ...(Array.isArray(face.embedding) ? { embedding: face.embedding } : {}),
      /* `anti_spoof_passed === false` é suspeita; `null`/ausente não afirma. */
      ...(face.anti_spoof_passed === false ? { spoofSuspect: true } : {}),
    };
    return deteccao;
  });
}

/**
 * Backend de detecção facial baseado na edge `detect-faces`.
 *
 * A edge recebe `{ imageBase64 }` e devolve as faces já detectadas. Não existe
 * `match` aqui: a busca 1:N continua na edge de reconhecimento, e o adaptador
 * declara a degradação para rastreio (A3 da Onda 214) em vez de fingir 1:N.
 */
export function criarFaceBackend(): FaceBackend {
  return {
    modelId: 'detect-faces/edge',
    async detect(frame, signal) {
      if (signal.aborted)
        throw new BackendUnavailableError('detect-faces', 'frame abortado antes do envio');
      const imageBase64 = base64DoFrame(frame);
      if (!imageBase64) {
        throw new BackendUnavailableError('detect-faces', 'frame sem pixels decodificáveis');
      }

      const { data, error } = await supabase.functions.invoke<unknown>('detect-faces', {
        body: { imageBase64 },
      });
      if (error)
        throw new BackendUnavailableError(
          'detect-faces',
          `detect-faces: ${await motivoDeErroDeEdge(error)}`
        );
      if (signal.aborted)
        throw new BackendUnavailableError('detect-faces', 'frame abortado durante o envio');
      return interpretarDeteccoes(data);
    },
  };
}
