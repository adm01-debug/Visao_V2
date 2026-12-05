/**
 * VISÃO - PPE Local ML Detection (COCO-SSD + heuristics)
 *
 * O COCO-SSD nao tem classe de EPI. O heuristico antigo tentava adivinhar
 * (capacete = `sports ball`/`bowl`/`frisbee`, colete = `backpack`, oculos =
 * `cell phone`) e chegava a declarar `missing` sem evidencia — falso positivo
 * de violacao de seguranca. N-072: sem o modelo dedicado de EPI a resposta
 * honesta e `unknown`; a deteccao real vem do caminho de visao (`usePPEVisionAI`
 * -> edge com provedor de visao).
 */
import { useCallback } from 'react';
import type { DetectedObject } from '../useMLModels';
import type { PPEType, PPEItem } from './types';

export function usePPELocalML() {
  const detectWithLocalML = useCallback(
    async (
      _video: HTMLVideoElement,
      _personBox: { x: number; y: number; width: number; height: number },
      _allObjects: DetectedObject[],
      requiredPPE: PPEType[]
    ): Promise<PPEItem[]> =>
      requiredPPE.map((type) => ({
        type,
        status: 'unknown' as const,
        confidence: 0,
        detectionMethod: 'heuristic' as const,
      })),
    []
  );

  return { detectWithLocalML };
}
