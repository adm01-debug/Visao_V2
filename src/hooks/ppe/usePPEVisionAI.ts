/**
 * VISÃO - PPE Vision AI Detection
 */
import { useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { PPEType, PPEItem, PPEStatus } from './types';

export interface PPEVisionAIOptions {
  /** Chamado uma vez por falha; antes o erro era engolido e virava "sem EPI". */
  onError?: (mensagem: string) => void;
}

export function usePPEVisionAI({ onError }: PPEVisionAIOptions = {}) {
  // Via ref: o detector usa este hook como dependencia de efeito e um callback
  // inline recriaria o detector a cada render.
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const detectWithVisionAI = useCallback(
    async (imageData: string, requiredPPE: PPEType[]): Promise<PPEItem[]> => {
      try {
        const { data, error } = await supabase.functions.invoke('analyze-image', {
          body: {
            imageBase64: imageData,
            analysisType: 'safety',
            prompt: `Analyze this image for Personal Protective Equipment (PPE).
For each of the following items, determine if it is:
- "detected": clearly visible and worn by the person
- "missing": not visible or not worn
- "unknown": cannot determine

Required PPE to check: ${requiredPPE.join(', ')}

Respond in JSON format:
{
  "items": [
    { "type": "helmet", "status": "detected", "confidence": 0.95 },
    { "type": "vest", "status": "missing", "confidence": 0.90 }
  ]
}`,
          },
        });
        if (error) throw error;
        const response = data?.analysis || data;
        if (response?.items) {
          return response.items.map((item: Record<string, unknown>) => ({
            type: item.type as PPEType,
            status: item.status as PPEStatus,
            // Confianca ausente vira null: inventar 0.8 fazia o item passar em
            // qualquer limiar >= 0.8 como se a IA tivesse certeza.
            confidence:
              typeof item.confidence === 'number' && Number.isFinite(item.confidence)
                ? Math.min(1, Math.max(0, item.confidence))
                : null,
            detectionMethod: 'vision-ai' as const,
          }));
        }
        return [];
      } catch (err) {
        // Silencio escondia API fora do ar: o operador via "sem EPI" em vez de erro.
        onErrorRef.current?.(err instanceof Error ? err.message : String(err));
        return [];
      }
    },
    []
  );

  return { detectWithVisionAI };
}
