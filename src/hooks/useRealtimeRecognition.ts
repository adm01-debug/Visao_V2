/**
 * Hook para reconhecimento facial em tempo real
 * Captura frames de uma câmera/vídeo e compara com pessoas cadastradas
 *
 * ## Por que local e não edge function
 *
 * A versão anterior chamava `supabase.functions.invoke('compare-faces')`
 * esperando `data.results[]`, mas a edge `compare-faces` só aceita
 * `{ sourceImage, targetImage, threshold }` (sem galeria, sem `results`).
 * Toda captura caía no catch e a tela dizia "Erro desconhecido": o
 * reconhecimento nunca aconteceu.
 *
 * O cadastro de pessoas grava o descritor do face-api.js (128D) em
 * `registered_persons.face_encoding`, e `useFaceAPI` extrai esse mesmo
 * descritor do frame no navegador. Reconhecer localmente usa a régua certa,
 * sem rede por captura. O julgamento é do módulo puro
 * `@/lib/faces/localFaceMatch` — aqui não há segunda definição de "conhecido".
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useFaceAPI } from './useFaceAPI';
import {
  LOCAL_FACE_MODEL_VERSION,
  matchLocalFace,
  describeLocalFaceRejection,
  type LocalFaceGalleryEntry,
} from '@/lib/faces/localFaceMatch';

export interface RecognizedFace {
  id: string;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  confidence: number;
  quality: number;
  attributes?: {
    age?: number;
    gender?: string;
    emotion?: string;
    glasses?: boolean;
    mask?: boolean;
    beard?: boolean;
  };
  isKnown: boolean;
  bestMatch?: {
    personId: string;
    personName: string;
    photoUrl: string | null;
    listType: string | null;
    similarity: number;
  };
  timestamp: Date;
}

export interface RealtimeRecognitionConfig {
  /** Intervalo entre capturas em ms */
  captureInterval: number;
  /** Threshold de similaridade para match (0-1) */
  matchThreshold: number;
  /** Qualidade mínima para processar face */
  minQuality: number;
  /** Máximo de faces por frame */
  maxFaces: number;
  /** Gerar alertas para desconhecidos */
  alertOnUnknown: boolean;
  /** Gerar alertas para blacklist */
  alertOnBlacklist: boolean;
  /** Cooldown de alertas em segundos */
  alertCooldown: number;
}

const defaultConfig: RealtimeRecognitionConfig = {
  captureInterval: 2000, // 2 segundos
  matchThreshold: 0.6,
  minQuality: 0.4,
  maxFaces: 5,
  alertOnUnknown: false,
  alertOnBlacklist: true,
  alertCooldown: 60,
};

export interface UseRealtimeRecognitionOptions {
  cameraId?: string;
  cameraName?: string;
  config?: Partial<RealtimeRecognitionConfig>;
  onFaceRecognized?: (face: RecognizedFace) => void;
  onUnknownFace?: (face: RecognizedFace) => void;
  onBlacklistDetected?: (face: RecognizedFace) => void;
  onError?: (error: string) => void;
}

/**
 * Converte a "similaridade" configurada (0-1) no corte de distância euclidiana
 * usado pelo face-api. `similarity = 1 - distance / 2` é a conversão inversa
 * de `toSimilarity` em `localFaceMatch`.
 */
export const distanceFromSimilarity = (similarity: number): number =>
  Math.min(2, Math.max(0.01, (1 - similarity) * 2));

/** Carrega a galeria de descritores face-api do dono (RLS aplica o filtro). */
export async function loadLocalFaceGallery(): Promise<LocalFaceGalleryEntry[]> {
  const { data, error } = await supabase
    .from('registered_persons')
    .select('id, name, list_type, face_encoding, is_active')
    .eq('is_active', true)
    .not('face_encoding', 'is', null);
  if (error) throw error;

  const rows = (data ?? []) as unknown as Array<{
    id: string;
    name: string | null;
    list_type: string | null;
    face_encoding: unknown;
  }>;

  const entries: LocalFaceGalleryEntry[] = [];
  for (const row of rows) {
    const raw = row.face_encoding;
    const parsed: unknown =
      typeof raw === 'string'
        ? (() => {
            try {
              return JSON.parse(raw);
            } catch {
              return null;
            }
          })()
        : raw;
    const candidate = Array.isArray(parsed)
      ? parsed
      : (parsed as { encoding?: unknown } | null)?.encoding;
    if (!Array.isArray(candidate)) continue;
    const descriptor = candidate.map((v) => Number(v));

    entries.push({
      id: row.id,
      personId: row.id,
      personName: row.name,
      listType: row.list_type,
      descriptor,
      modelVersion: LOCAL_FACE_MODEL_VERSION,
    });
  }
  return entries;
}

/** Decodifica base64 (com ou sem data URL) em HTMLImageElement carregado. */
function base64ToImage(imageBase64: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const src = imageBase64.startsWith('data:')
      ? imageBase64
      : `data:image/jpeg;base64,${imageBase64}`;
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao decodificar o quadro capturado'));
    img.src = src;
  });
}

export function useRealtimeRecognition(options: UseRealtimeRecognitionOptions = {}) {
  const {
    cameraId: _cameraId = 'default',
    cameraName: _cameraName = 'Câmera',
    config: userConfig,
    onFaceRecognized,
    onUnknownFace,
    onBlacklistDetected,
    onError,
  } = options;

  const config = { ...defaultConfig, ...userConfig };
  const cameraId = _cameraId;

  const [isProcessing, setIsProcessing] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [recognizedFaces, setRecognizedFaces] = useState<RecognizedFace[]>([]);
  const [stats, setStats] = useState({
    totalDetections: 0,
    knownFaces: 0,
    unknownFaces: 0,
    lastProcessingTime: 0,
  });
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isProcessingRef = useRef(false);
  const alertCooldownRef = useRef<Map<string, number>>(new Map());
  const galleryRef = useRef<{ at: number; entries: LocalFaceGalleryEntry[] }>({
    at: 0,
    entries: [],
  });

  const faceAPI = useFaceAPI({ autoLoadModels: true });

  /**
   * Captura um frame do vídeo como base64
   */
  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || video.readyState < 2) {
      return null;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    return dataUrl.split(',')[1] ?? '';
  }, []);

  /** Galeria com cache de 60 s: cadastro novo aparece sem recarregar a página. */
  const gallery = useCallback(async (): Promise<LocalFaceGalleryEntry[]> => {
    const now = Date.now();
    if (now - galleryRef.current.at < 60_000) return galleryRef.current.entries;
    const entries = await loadLocalFaceGallery();
    galleryRef.current = { at: now, entries };
    return entries;
  }, []);

  /**
   * Processa um frame para reconhecimento facial
   */
  const processFrame = useCallback(
    async (imageBase64: string): Promise<RecognizedFace[]> => {
      const startTime = Date.now();
      setIsProcessing(true);
      setError(null);

      try {
        if (!faceAPI.modelsLoaded) await faceAPI.loadModels();
        if (!faceAPI.modelsLoaded) {
          throw new Error(faceAPI.error || 'Modelos de reconhecimento indisponíveis');
        }

        const img = await base64ToImage(imageBase64);
        const detections = await faceAPI.detectFaces(img);
        const known = await gallery();
        const threshold = distanceFromSimilarity(config.matchThreshold);
        const processingTime = Date.now() - startTime;
        const faces: RecognizedFace[] = [];

        for (const detection of detections.slice(0, Math.max(1, config.maxFaces))) {
          const descriptor = detection.descriptor ? Array.from(detection.descriptor) : [];
          const match = matchLocalFace(descriptor, known, threshold, LOCAL_FACE_MODEL_VERSION);

          if (!match.ok) {
            // Recusa declarada: nada é afirmado sobre a pessoa.
            setError(describeLocalFaceRejection(match.reason));
          }

          const best =
            match.ok &&
            match.outcome.best &&
            (match.outcome.best.verdict === 'identified' ||
              match.outcome.best.verdict === 'candidate')
              ? match.outcome.best
              : null;

          const face: RecognizedFace = {
            id: `face-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
            boundingBox: {
              x: detection.box.x,
              y: detection.box.y,
              width: detection.box.width,
              height: detection.box.height,
            },
            confidence: detection.score ?? 0,
            quality: detection.score ?? 0,
            isKnown: best !== null,
            bestMatch: best
              ? {
                  personId: best.personId,
                  personName: best.personName || 'Não identificado',
                  photoUrl: null,
                  listType: best.listType,
                  similarity: best.similarity ?? 0,
                }
              : undefined,
            timestamp: new Date(),
          };

          faces.push(face);

          // Callbacks e alertas
          if (face.isKnown && face.bestMatch) {
            onFaceRecognized?.(face);

            // Verificar blacklist
            if (face.bestMatch.listType === 'blacklist' && config.alertOnBlacklist) {
              const cooldownKey = `blacklist-${face.bestMatch.personId}`;
              const lastAlert = alertCooldownRef.current.get(cooldownKey) || 0;

              if (Date.now() - lastAlert > config.alertCooldown * 1000) {
                alertCooldownRef.current.set(cooldownKey, Date.now());
                onBlacklistDetected?.(face);
                toast.error(`ALERTA: ${face.bestMatch.personName} (bloqueado) detectado!`, {
                  duration: 10000,
                });
              }
            }
          } else {
            onUnknownFace?.(face);

            if (config.alertOnUnknown) {
              const cooldownKey = `unknown-${cameraId}`;
              const lastAlert = alertCooldownRef.current.get(cooldownKey) || 0;

              if (Date.now() - lastAlert > config.alertCooldown * 1000) {
                alertCooldownRef.current.set(cooldownKey, Date.now());
                toast.warning('Pessoa não identificada detectada', {
                  duration: 5000,
                });
              }
            }
          }
        }

        // Atualizar estado
        setRecognizedFaces((prev) => {
          // Manter faces dos últimos 5 segundos + novas faces
          const now = Date.now();
          const recentFaces = prev.filter((f) => now - f.timestamp.getTime() < 5000);
          return [...recentFaces, ...faces];
        });

        setStats((prev) => ({
          totalDetections: prev.totalDetections + faces.length,
          knownFaces: prev.knownFaces + faces.filter((f) => f.isKnown).length,
          unknownFaces: prev.unknownFaces + faces.filter((f) => !f.isKnown).length,
          lastProcessingTime: processingTime,
        }));

        return faces;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Erro desconhecido';
        setError(errorMsg);
        onError?.(errorMsg);
        return [];
      } finally {
        setIsProcessing(false);
        isProcessingRef.current = false;
      }
    },
    [
      cameraId,
      config,
      faceAPI,
      gallery,
      onFaceRecognized,
      onUnknownFace,
      onBlacklistDetected,
      onError,
    ]
  );

  /**
   * Inicia o reconhecimento contínuo
   */
  const start = useCallback(
    (video: HTMLVideoElement, canvas: HTMLCanvasElement) => {
      videoRef.current = video;
      canvasRef.current = canvas;

      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }

      setIsRunning(true);

      const captureAndProcess = async () => {
        if (isProcessingRef.current) return;
        isProcessingRef.current = true;
        const frame = captureFrame();
        if (frame) {
          await processFrame(frame);
        } else {
          isProcessingRef.current = false;
        }
      };

      void captureAndProcess();
      intervalRef.current = setInterval(captureAndProcess, config.captureInterval);
    },
    [captureFrame, processFrame, config.captureInterval]
  );

  /**
   * Para o reconhecimento
   */
  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
    videoRef.current = null;
    canvasRef.current = null;
  }, []);

  /**
   * Processa uma única imagem (manual)
   */
  const processImage = useCallback(
    async (imageBase64: string) => {
      return processFrame(imageBase64);
    },
    [processFrame]
  );

  /**
   * Limpa as faces reconhecidas
   */
  const clearFaces = useCallback(() => {
    setRecognizedFaces([]);
  }, []);

  /**
   * Reseta estatísticas
   */
  const resetStats = useCallback(() => {
    setStats({
      totalDetections: 0,
      knownFaces: 0,
      unknownFaces: 0,
      lastProcessingTime: 0,
    });
  }, []);

  // Cleanup ao desmontar
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    warmupStatus: faceAPI.warmupStatus,
    warmupLabel: faceAPI.warmupLabel,
    isProcessing,
    isRunning,
    recognizedFaces,
    stats,
    error,
    start,
    stop,
    processImage,
    clearFaces,
    resetStats,
  };
}
