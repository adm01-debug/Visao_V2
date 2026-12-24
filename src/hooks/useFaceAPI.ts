/**
 * VISÃO - Sistema de Vigilância Inteligente
 * Hook: useFaceAPI
 *
 * Wrapper leve para face-api.js usado por:
 * - FaceRecognitionPage (detecção em UI)
 * - useFaceDetection (wrapper consolidado)
 * - useFaceRecognitionAlerts (tipos)
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';
import { getModelUrl } from '@/config/models_config';
import { rotuloWarmup } from '@/lib/vision/warmup';
import type { WarmupStatus } from '@/lib/vision/warmup';

// ============================================
// TIPOS
// ============================================

export interface FaceDetection {
  box: { x: number; y: number; width: number; height: number };
  score?: number;
  descriptor?: Float32Array;
}

export type FaceMatchStatus = 'known' | 'unknown' | 'blacklist' | 'vip';

export interface FaceMatch {
  personId?: string;
  personName?: string;
  status?: FaceMatchStatus;
  similarity?: number;
  isMatch?: boolean;
}

interface UseFaceAPIOptions {
  autoLoadModels?: boolean;
}

interface UseFaceAPIReturn {
  modelsLoaded: boolean;
  isLoaded: boolean;
  isLoading: boolean;
  error: string | null;
  /** Estagio de warmup do modelo — nao confundir com "nada detectado". */
  warmupStatus: WarmupStatus;
  warmupLabel: string;
  warmupReadyAt: number | null;
  loadModels: () => Promise<void>;
  detectFaces: (
    input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
  ) => Promise<FaceDetection[]>;
}

// ============================================
// HOOK
// ============================================

export function useFaceAPI(options: UseFaceAPIOptions = {}): UseFaceAPIReturn {
  const { autoLoadModels = false } = options;

  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warmupStatus, setWarmupStatus] = useState<WarmupStatus>('idle');
  const [warmupReadyAt, setWarmupReadyAt] = useState<number | null>(null);
  const loadingRef = useRef<Promise<void> | null>(null);

  const modelUrl = useMemo(() => getModelUrl(), []); // cdn (default) ou /models (local)

  const loadModels = useCallback(async () => {
    if (modelsLoaded) return;
    if (loadingRef.current) return loadingRef.current;

    setIsLoading(true);
    setError(null);

    setWarmupStatus('warming');
    loadingRef.current = (async () => {
      try {
        // TinyFaceDetector é leve e suficiente para o overlay/preview
        await faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl);
        // Landmarks + descriptor (para encoding/matching local)
        await faceapi.nets.faceLandmark68Net.loadFromUri(modelUrl);
        await faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl);
        setModelsLoaded(true);
        setWarmupStatus('ready');
        setWarmupReadyAt(Date.now());
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Falha ao carregar modelos';
        setError(msg);
        setModelsLoaded(false);
        setWarmupStatus('error');
      } finally {
        setIsLoading(false);
        loadingRef.current = null;
      }
    })();

    return loadingRef.current;
  }, [modelUrl, modelsLoaded]);

  const warmupLabel = useMemo(() => rotuloWarmup(warmupStatus), [warmupStatus]);

  useEffect(() => {
    if (autoLoadModels) {
      void loadModels();
    }
  }, [autoLoadModels, loadModels]);

  const detectFaces = useCallback(
    async (
      input: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
    ): Promise<FaceDetection[]> => {
      setError(null);

      if (!modelsLoaded) {
        await loadModels();
      }

      if (!faceapi.nets.tinyFaceDetector.isLoaded) return [];

      const detections = await faceapi
        .detectAllFaces(
          input,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.5 })
        )
        .withFaceLandmarks()
        .withFaceDescriptors();

      return detections.map((d) => ({
        box: {
          x: d.detection.box.x,
          y: d.detection.box.y,
          width: d.detection.box.width,
          height: d.detection.box.height,
        },
        score: d.detection.score,
        descriptor: d.descriptor,
      }));
    },
    [loadModels, modelsLoaded]
  );

  return {
    modelsLoaded,
    isLoaded: modelsLoaded,
    isLoading,
    error,
    warmupStatus,
    warmupLabel,
    warmupReadyAt,
    loadModels,
    detectFaces,
  };
}

export default useFaceAPI;
