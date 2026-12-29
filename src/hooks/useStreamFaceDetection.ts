/**
 * useStreamFaceDetection (Refactored)
 * Types extracted to ./stream-face-detection/streamFaceTypes.ts
 */
import { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DetectedFace, ListType } from '@/components/FaceRecognitionOverlay';
import { loadLocalFaceGallery } from './useRealtimeRecognition';
import { useFaceAPI } from './useFaceAPI';
import {
  LOCAL_FACE_MODEL_VERSION,
  matchLocalFace,
  type LocalFaceGalleryEntry,
} from '@/lib/faces/localFaceMatch';
import { useFaceRecognitionConfig } from './useFaceRecognitionConfig';
import { toast } from 'sonner';
import { playAlertSound } from '@/lib/alertSounds';
import { motivoDeErroDeEdge } from '@/lib/edgeErrorReason';
import { logger } from '@/lib/logger';
import type {
  FaceDetectionResult,
  UseStreamFaceDetectionOptions,
  FaceDetectionStats,
  UseStreamFaceDetectionReturn,
} from './stream-face-detection/streamFaceTypes';

export type { UseStreamFaceDetectionOptions, UseStreamFaceDetectionReturn };

/** Texto mostrado na tela quando a lista de pessoas bloqueadas nao carregou. */
export const ERRO_LISTA_INDISPONIVEL = 'Lista de pessoas bloqueadas indisponivel';

export function useStreamFaceDetection({
  cameraId,
  detectionIntervalMs = 2000,
  autoStart = false,
  onFaceDetected,
  onAlert,
  minConfidence = 0.5,
  enableAlertSound = true,
}: UseStreamFaceDetectionOptions): UseStreamFaceDetectionReturn {
  const [faces, setFaces] = useState<DetectedFace[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isActive, setIsActive] = useState(autoStart);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<FaceDetectionStats>({
    totalDetections: 0,
    knownFaces: 0,
    unknownFaces: 0,
    alerts: 0,
    avgProcessingTime: 0,
  });
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const galleryRef = useRef<{ at: number; entries: LocalFaceGalleryEntry[] }>({
    at: 0,
    entries: [],
  });
  // E156: a config salva em Configuracoes vale tambem aqui.
  const { config: configReconhecimento } = useFaceRecognitionConfig();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const processingTimesRef = useRef<number[]>([]);
  const lastAlertTimeRef = useRef<Map<string, number>>(new Map());
  const faceAPI = useFaceAPI({ autoLoadModels: true });

  const captureFrame = useCallback((video: HTMLVideoElement): string | null => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.8).replace(/^data:image\/\w+;base64,/, '');
    } catch {
      return null;
    }
  }, []);

  const matchFaceWithRegistered = useCallback(
    async (
      faceEncoding: unknown,
      // Padrao so para chamada direta: o detector sempre passa a tolerancia
      // configurada pelo usuario (E156).
      thresholdDistance = 0.6
    ): Promise<{
      personId?: string;
      personName?: string;
      listType: ListType;
      isKnown: boolean;
      similarity?: number;
      /** A lista de pessoas nao pode ser lida: o rosto nao foi comparado. */
      falhaAoConsultarLista?: boolean;
    }> => {
      // Sem descritor não há o que comparar: recusa declarada, não "desconhecido".
      if (!Array.isArray(faceEncoding) || faceEncoding.length === 0) {
        return { listType: 'unknown', isKnown: false };
      }
      try {
        const now = Date.now();
        if (now - galleryRef.current.at > 60_000) {
          galleryRef.current = { at: now, entries: await loadLocalFaceGallery() };
        }
        const result = matchLocalFace(
          faceEncoding.map((v) => Number(v)),
          galleryRef.current.entries,
          thresholdDistance,
          LOCAL_FACE_MODEL_VERSION
        );
        if (!result.ok) return { listType: 'unknown', isKnown: false };
        const best = result.outcome.best;
        if (!best || best.verdict === 'unidentified' || best.verdict === 'incomparable') {
          return { listType: 'unknown', isKnown: false };
        }
        return {
          personId: best.personId,
          personName: best.personName ?? undefined,
          listType: (best.listType as ListType) || 'whitelist',
          isKnown: true,
          similarity: best.similarity ?? undefined,
        };
      } catch (err) {
        // Sem a lista de pessoas nao da para afirmar que o rosto e desconhecido:
        // pessoa bloqueada passaria como anonima. O erro sobe para a tela.
        setError(ERRO_LISTA_INDISPONIVEL);
        logger.warn('[useStreamFaceDetection] lista indisponivel:', await motivoDeErroDeEdge(err));
        return { listType: 'unknown', isKnown: false, falhaAoConsultarLista: true };
      }
    },
    []
  );

  const processFrame = useCallback(
    async (videoElement: HTMLVideoElement): Promise<DetectedFace[]> => {
      if (isProcessing) return [];
      setIsProcessing(true);
      // O erro de lista e do ciclo anterior; processFrame o repoe se falhar de novo.
      setError((anterior) => (anterior === ERRO_LISTA_INDISPONIVEL ? anterior : null));
      const startTime = performance.now();
      try {
        // O casamento 1:N exige o descritor do rosto. A edge `detect-faces`
        // devolve apenas caixas (a IA de visão não produz descritor), então o
        // descritor sai do face-api local — a mesma régua do cadastro (128D).
        if (!faceAPI.modelsLoaded) await faceAPI.loadModels();
        const localDetections = faceAPI.modelsLoaded ? await faceAPI.detectFaces(videoElement) : [];

        type FrameFace = {
          bbox: [number, number, number, number];
          score: number;
          descriptor?: Float32Array | number[];
          attributes?: FaceDetectionResult['faces'][number]['attributes'];
        };
        let boxes: FrameFace[];
        if (localDetections.length > 0) {
          boxes = localDetections.map((d) => ({
            bbox: [d.box.x, d.box.y, d.box.width, d.box.height] as [number, number, number, number],
            score: d.score ?? 0,
            descriptor: d.descriptor,
          }));
        } else {
          const imageBase64 = captureFrame(videoElement);
          if (!imageBase64) throw new Error('Falha ao capturar frame');
          const { data, error: fnError } = await supabase.functions.invoke('detect-faces', {
            body: { imageBase64 },
          });
          if (fnError) throw fnError;
          const result = data as FaceDetectionResult;
          boxes = (result?.faces ?? []).map((f) => ({
            bbox: f.bbox,
            score: f.confidence,
            attributes: f.attributes,
          }));
        }
        if (boxes.length === 0) {
          setFaces([]);
          return [];
        }
        const vw = videoElement.videoWidth || 640;
        const vh = videoElement.videoHeight || 480;
        const detectedFaces: DetectedFace[] = await Promise.all(
          boxes
            .filter((f) => f.score >= minConfidence)
            .map(async (face, index) => {
              const [x, y, width, height] = face.bbox;
              const descriptor = face.descriptor;
              const matchResult = await matchFaceWithRegistered(
                descriptor ? Array.from(descriptor) : null,
                configReconhecimento.matchThreshold
              );
              return {
                id: `${cameraId}-face-${index}-${Date.now()}`,
                boundingBox: {
                  x: (x / vw) * 100,
                  y: (y / vh) * 100,
                  width: (width / vw) * 100,
                  height: (height / vh) * 100,
                },
                personId: matchResult.personId,
                personName: matchResult.personName,
                listType: matchResult.listType,
                similarity: matchResult.similarity ?? face.score ?? 0,
                isKnown: matchResult.isKnown,
                timestamp: new Date(),
                emotions: face.attributes?.emotion
                  ? {
                      dominant: face.attributes.emotion.dominant,
                      confidence: face.attributes.emotion.confidence,
                    }
                  : undefined,
                age: face.attributes?.age,
                gender: face.attributes?.gender,
              };
            })
        );
        const endTime = performance.now();
        const pt = endTime - startTime;
        processingTimesRef.current.push(pt);
        if (processingTimesRef.current.length > 10) processingTimesRef.current.shift();
        const avgTime =
          processingTimesRef.current.reduce((a, b) => a + b, 0) / processingTimesRef.current.length;
        setStats((prev) => ({
          totalDetections: prev.totalDetections + detectedFaces.length,
          knownFaces: prev.knownFaces + detectedFaces.filter((f) => f.isKnown).length,
          unknownFaces: prev.unknownFaces + detectedFaces.filter((f) => !f.isKnown).length,
          alerts: prev.alerts + detectedFaces.filter((f) => f.listType === 'blacklist').length,
          avgProcessingTime: Math.round(avgTime),
        }));
        for (const face of detectedFaces) {
          if (face.listType === 'blacklist') {
            const last = lastAlertTimeRef.current.get(face.personId || 'unknown');
            if (!last || Date.now() - last > 30000) {
              lastAlertTimeRef.current.set(face.personId || 'unknown', Date.now());
              if (enableAlertSound) playAlertSound('critical');
              toast.error('ALERTA: Pessoa bloqueada detectada!', {
                description: face.personName || 'Pessoa não identificada',
                duration: 10000,
              });
              onAlert?.(face);
            }
          }
        }
        setFaces(detectedFaces);
        onFaceDetected?.(detectedFaces);
        return detectedFaces;
      } catch (err) {
        setError(await motivoDeErroDeEdge(err));
        return [];
      } finally {
        setIsProcessing(false);
      }
    },
    [
      cameraId,
      captureFrame,
      isProcessing,
      matchFaceWithRegistered,
      configReconhecimento.matchThreshold,
      faceAPI,
      minConfidence,
      enableAlertSound,
      onAlert,
      onFaceDetected,
    ]
  );

  const start = useCallback(() => {
    setIsActive(true);
    setError(null);
  }, []);
  const stop = useCallback(() => {
    setIsActive(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);
  const clearFaces = useCallback(() => setFaces([]), []);

  useEffect(() => {
    if (!isActive) return;
    const findVideo = (): HTMLVideoElement | null => {
      const v = document.querySelector(`video[data-camera-id="${cameraId}"]`) as HTMLVideoElement;
      if (v) return v;
      for (const el of document.querySelectorAll('video')) {
        if ((el as HTMLVideoElement).readyState >= 2 && (el as HTMLVideoElement).videoWidth > 0)
          return el as HTMLVideoElement;
      }
      return null;
    };
    const run = () => {
      const v = findVideo();
      if (v && v.readyState >= 2) {
        videoRef.current = v;
        processFrame(v);
      }
    };
    const t = setTimeout(run, 1000);
    intervalRef.current = setInterval(run, detectionIntervalMs);
    return () => {
      clearTimeout(t);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isActive, cameraId, detectionIntervalMs, processFrame]);

  useEffect(
    () => () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    },
    []
  );

  return { faces, isProcessing, isActive, error, stats, start, stop, processFrame, clearFaces };
}

export default useStreamFaceDetection;
