/**
 * VIS?O - prova de movimento por frame (N-003).
 *
 * Guarda o frame anterior e compara com o atual para dizer se a c?mera viu
 * movimento. Alimenta a condi??o de regra `motion_detection`, que o banco e a
 * UI de regras j? aceitavam mas a avalia??o ignorava ? a regra existia e nunca
 * disparava.
 *
 * O primeiro frame s? vira refer?ncia (n?o h? com o que comparar). A cada
 * leitura a referência avança, ent?o movimento cont?nuo n?o se "esconde".
 */
import { useCallback, useRef } from 'react';
import { detectMotion, type FrameLike, type MotionAnalysis } from '@/lib/motionDetector';

export interface MotionProbeOptions {
  /** Largura m?xima da amostra: resolu??o alta n?o melhora a decis?o. */
  maxWidth?: number;
}

export function useMotionProbe(
  getFrame: (() => ImageData | null) | undefined,
  options: MotionProbeOptions = {}
) {
  const previousRef = useRef<FrameLike | null>(null);
  const lastResultRef = useRef<MotionAnalysis | null>(null);
  const getFrameRef = useRef(getFrame);
  getFrameRef.current = getFrame;
  const maxWidthRef = useRef(options.maxWidth);
  maxWidthRef.current = options.maxWidth;

  const probe = useCallback((): MotionAnalysis | null => {
    const frame = getFrameRef.current?.() ?? null;
    if (!frame) {
      lastResultRef.current = null;
      return null;
    }

    const current = toComparable(frame, maxWidthRef.current);
    if (!current) return null;

    const previous = previousRef.current;
    previousRef.current = current;

    if (!previous) {
      lastResultRef.current = null;
      return null;
    }

    const result = detectMotion(current, previous);
    lastResultRef.current = result;
    return result;
  }, []);

  const reset = useCallback(() => {
    previousRef.current = null;
    lastResultRef.current = null;
  }, []);

  const lastResult = useCallback(() => lastResultRef.current, []);

  return { probe, reset, lastResult };
}

/**
 * Deixa o frame no tamanho compar?vel. O `ImageData` vem no tamanho do v?deo;
 * acima de `maxWidth` reamostra para que dois frames com resolu??es diferentes
 * do mesmo stream continuem compar?veis.
 */
function toComparable(frame: ImageData, maxWidth?: number): FrameLike | null {
  if (!maxWidth || frame.width <= maxWidth) return frame;

  const scale = maxWidth / frame.width;
  const width = Math.max(1, Math.round(frame.width * scale));
  const height = Math.max(1, Math.round(frame.height * scale));
  const data = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    const sy = Math.min(frame.height - 1, Math.floor(y / scale));
    for (let x = 0; x < width; x += 1) {
      const sx = Math.min(frame.width - 1, Math.floor(x / scale));
      const from = (sy * frame.width + sx) * 4;
      const to = (y * width + x) * 4;
      data[to] = frame.data[from] ?? 0;
      data[to + 1] = frame.data[from + 1] ?? 0;
      data[to + 2] = frame.data[from + 2] ?? 0;
      data[to + 3] = frame.data[from + 3] ?? 0;
    }
  }

  return { width, height, data };
}
