/**
 * VIS?O - Detec??o de movimento por diferen?a de frames (N-003).
 *
 * Compara o frame atual com o frame de refer?ncia e devolve a fra??o de
 * pixels alterados. Roda 100% no browser sobre `ImageData`, sem hardware
 * dedicado e sem chamar a IA ? ? o detector que alimenta a condi??o de
 * regra `motion_detection`, que antes existia no enum do banco e na UI de
 * regras mas nunca era avaliada.
 *
 * Regras de c?lculo:
 * - amostragem por passo (`step`) para custar barato em 640x480;
 * - diferen?a em lumin?ncia (0,299R + 0,587G + 0,114B), que ignora ru?do crom?tico;
 * - pixel conta como "alterado" acima de `pixelThreshold`;
 * - fra??o alterada acima de `ratioThreshold` = movimento.
 */

export interface MotionDetectorConfig {
  /** Diferen?a m?nima de lumin?ncia (0-255) para o pixel contar como alterado. */
  pixelThreshold?: number;
  /** Fra??o m?nima de pixels alterados (0-1) para considerar movimento. */
  ratioThreshold?: number;
  /** Passo de amostragem em pixels (1 = todos). */
  step?: number;
}

export interface MotionAnalysis {
  /** Fra??o de pixels amostrados que mudaram (0-1). */
  ratio: number;
  /** Quantidade de pixels amostrados. */
  totalSamples: number;
  /** Quantidade de pixels alterados. */
  changedSamples: number;
  /** true quando `ratio` supera `ratioThreshold`. */
  detected: boolean;
}

export const MOTION_DEFAULTS = {
  pixelThreshold: 25,
  ratioThreshold: 0.02,
  step: 4,
} as const;

function luminancia(data: Uint8ClampedArray, offset: number): number {
  return (
    0.299 * (data[offset] ?? 0) + 0.587 * (data[offset + 1] ?? 0) + 0.114 * (data[offset + 2] ?? 0)
  );
}

/** O que o detector precisa de um frame ? `ImageData` satisfaz sem convers?o. */
export interface FrameLike {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/**
 * Compara dois frames de mesmo tamanho.
 *
 * Devolve `null` quando os tamanhos divergem (frame de resolu??o diferente n?o
 * ? compar?vel: tratar como movimento daria alerta falso em toda troca de
 * qualidade do stream).
 */
export function detectMotion(
  current: FrameLike,
  reference: FrameLike,
  config: MotionDetectorConfig = {}
): MotionAnalysis | null {
  if (current.width !== reference.width || current.height !== reference.height) return null;

  const pixelThreshold = config.pixelThreshold ?? MOTION_DEFAULTS.pixelThreshold;
  const ratioThreshold = config.ratioThreshold ?? MOTION_DEFAULTS.ratioThreshold;
  const step = Math.max(1, Math.floor(config.step ?? MOTION_DEFAULTS.step));

  const a = current.data;
  const b = reference.data;
  let totalSamples = 0;
  let changedSamples = 0;

  for (let y = 0; y < current.height; y += step) {
    for (let x = 0; x < current.width; x += step) {
      const offset = (y * current.width + x) * 4;
      totalSamples += 1;
      if (Math.abs(luminancia(a, offset) - luminancia(b, offset)) >= pixelThreshold) {
        changedSamples += 1;
      }
    }
  }

  const ratio = totalSamples === 0 ? 0 : changedSamples / totalSamples;
  return { ratio, totalSamples, changedSamples, detected: ratio >= ratioThreshold };
}
