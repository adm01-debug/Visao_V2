/**
 * VISÃO - Sistema de Vigilância Inteligente
 * Hook: useVideoStream (Refactored)
 *
 * Gerencia conexão e reprodução de streams de vídeo.
 * Suporta HLS (via hls.js), WebRTC e fallback para vídeo nativo.
 */

import { useRef, useCallback, useEffect } from 'react';
import type Hls from 'hls.js';
import {
  StreamConfig,
  StreamState,
  StreamQuality,
  StreamEvents,
  defaultStreamConfig,
} from '@/types/streaming';
import { useStreamState, initialStats } from './video-stream/useStreamState';
import { useHLSConnection } from './video-stream/useHLSConnection';
import { useWhepConnection } from './video-stream/useWhepConnection';
import { useMjpegConnection } from './video-stream/useMjpegConnection';
import { useStreamControls } from './video-stream/useStreamControls';
import { useStreamStats } from './video-stream/useStreamStats';
import { logPreviewEvent } from '@/lib/previewTelemetry';
import { useBandwidthSampler } from './video-stream/useBandwidthSampler';

// ============================================
// TIPOS DO HOOK
// ============================================

/**
 * E145 — uma amostra de banda por minuto de reprodução. Formato idêntico ao
 * `recordSample` do `useBandwidthMonitor`, para o player só repassar.
 */
export interface AmostraBanda {
  camera_id: string;
  bytes_received: number;
  bitrate_kbps: number;
  window_seconds: number;
  resolution?: string;
  stream_type?: 'main' | 'sub' | 'hls' | 'webrtc';
}

interface UseVideoStreamOptions extends Partial<StreamConfig>, StreamEvents {
  url: string;
  autoPlay?: boolean;
  externalVideoRef?: React.RefObject<HTMLVideoElement>;
  /** Identifica a camera nos eventos de telemetria do player. */
  cameraId?: string | null;
  /** E145: desliga a medição de banda quando o player não deve gravar amostra. */
  medirBanda?: boolean;
  /**
   * E145: quem grava a amostra (`recordSample` do `useBandwidthMonitor`). O
   * player não importa o monitor para não exigir AuthProvider em todo lugar.
   */
  gravarAmostraBanda?: (input: AmostraBanda) => Promise<unknown>;
}

interface UseVideoStreamReturn {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  /** Elemento `<img>` do player MJPEG — o player o renderiza quando `protocol === 'mjpeg'`. */
  mjpegRef: React.RefObject<HTMLImageElement | null>;
  state: StreamState;
  connect: () => Promise<void>;
  disconnect: () => void;
  play: () => Promise<void>;
  pause: () => void;
  togglePlay: () => Promise<void>;
  toggleMute: () => void;
  setVolume: (volume: number) => void;
  setQuality: (quality: StreamQuality) => void;
  takeSnapshot: () => string | null;
  toggleFullscreen: () => Promise<void>;
  reconnect: () => Promise<void>;
  getCurrentFrame: () => ImageData | null;
}

// ============================================
// HOOK PRINCIPAL
// ============================================

export function useVideoStream(options: UseVideoStreamOptions): UseVideoStreamReturn {
  const {
    url,
    protocol = 'hls',
    reconnection = defaultStreamConfig.reconnection,
    bufferLength = defaultStreamConfig.bufferLength,
    autoPlay = true,
    externalVideoRef,
    cameraId = null,
    medirBanda = true,
    gravarAmostraBanda,
    onConnect,
    onDisconnect,
    onPlay,
    onPause,
    onError,
    onStatsUpdate,
    onQualityChange,
    onSnapshot,
    onFrame,
  } = options;

  // Refs
  const internalVideoRef = useRef<HTMLVideoElement>(null);
  const videoRef = externalVideoRef || internalVideoRef;
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const connectionStartRef = useRef<number>(0);
  const sharedHlsRef = useRef<Hls | null>(null);
  // MJPEG é renderizado em `<img>` — `<video>` não decodifica multipart/x-mixed-replace.
  const mjpegRef = useRef<HTMLImageElement | null>(null);

  // Telemetria do player (N-038): um `started` por conexao bem-sucedida e um
  // `failed` por erro, sem repetir enquanto o estado nao mudar.
  const inicioConexaoRef = useRef<number>(0);
  const telemetriaRef = useRef({ started: false, failed: false });
  // `onConnect` so pode avisar sucesso de verdade (E134), nao o fim da tentativa.
  const avisouConectadoRef = useRef(false);

  // State management
  const { state, updateState, setStatus, setError, clearError, resetState } =
    useStreamState(onError);

  // Controls (play, pause, snapshot, etc.)
  const controlsStub = {
    play: async () => {
      const video = videoRef.current;
      if (!video) return;
      try {
        await video.play();
        updateState({ status: 'playing', isPlaying: true });
        onPlay?.();
      } catch {
        updateState({ isPlaying: false });
      }
    },
    pause: () => {
      const video = videoRef.current;
      if (!video) return;
      video.pause();
      updateState({ status: 'paused', isPlaying: false });
      onPause?.();
    },
  };

  // E145: o player informa o tamanho de cada fragmento; a amostra vai para
  // camera_bandwidth_samples pelo recordSample do monitor de banda. O sampler
  // recebe um ref porque play/pause muda a cada momento e nao pode recriar o HLS.
  const medicaoAtivaRef = useRef(false);
  medicaoAtivaRef.current = medirBanda && state.status === 'playing' && !document.hidden;
  const { registrarFragmento } = useBandwidthSampler({
    ativoRef: medicaoAtivaRef,
    cameraId: medirBanda ? cameraId : null,
    resolution: state.stats.resolution
      ? `${state.stats.resolution.width}x${state.stats.resolution.height}`
      : null,
    gravar: gravarAmostraBanda,
  });

  // Stats
  const { updateStats, statsIntervalRef } = useStreamStats({
    videoRef: videoRef as React.RefObject<HTMLVideoElement>,
    hlsRef: sharedHlsRef,
    connectionStartRef,
    reconnectAttempts: state.stats.reconnectAttempts,
    isPlaying: state.status === 'playing',
    updateState: updateState as (u: Record<string, unknown>) => void,
    onStatsUpdate,
  });
  // Indirection to break the connect <-> handleReconnect cycle.
  const connectRef = useRef<(() => Promise<void>) | undefined>(undefined);

  // Reconnection handler
  const handleReconnect = useCallback(async () => {
    if (!reconnection?.enabled) return;
    const attempts = state.stats.reconnectAttempts + 1;
    if (attempts > (reconnection.maxAttempts || 5)) {
      setError('TIMEOUT', `Falha após ${attempts} tentativas`, false);
      return;
    }
    setStatus('reconnecting');
    updateState({ stats: { ...state.stats, reconnectAttempts: attempts } });
    const delay =
      reconnection.delayMs! * Math.pow(reconnection.backoffMultiplier || 1.5, attempts - 1);
    reconnectTimeoutRef.current = setTimeout(() => {
      connectRef.current?.();
    }, delay);
  }, [reconnection, state.stats, setStatus, setError, updateState]);

  // HLS connection
  const { hlsRef, connectHLS, destroyHLS } = useHLSConnection({
    url,
    videoRef: videoRef as React.RefObject<HTMLVideoElement>,
    bufferLength,
    reconnection,
    autoPlay,
    setStatus: setStatus as (s: string) => void,
    setError: setError as (c: string, d?: string, r?: boolean) => void,
    clearError,
    updateState: updateState as (u: Record<string, unknown>) => void,
    updateStats,
    play: controlsStub.play,
    onQualityChange,
    onReconnect: handleReconnect,
    connectionStartRef,
    externalHlsRef: sharedHlsRef,
    onFragmentLoaded: registrarFragmento,
  });

  // WebRTC (WHEP): usado quando `protocol === 'webrtc'`; cai no HLS se falhar.
  const { connectMjpeg, closeMjpeg } = useMjpegConnection({
    imageRef: mjpegRef,
    setStatus,
    updateState: updateState as (u: Record<string, unknown>) => void,
    setError,
    clearError,
    onConnect,
  });

  const { connectWhep, closeWhep } = useWhepConnection({
    url,
    videoRef: videoRef as React.RefObject<HTMLVideoElement>,
    baseWebrtc: import.meta.env.VITE_MEDIAMTX_WEBRTC_URL,
    autoPlay,
    setStatus: setStatus as (s: string) => void,
    setError: setError as (c: string, d?: string, r?: boolean) => void,
    clearError,
    updateState: updateState as (u: Record<string, unknown>) => void,
    play: controlsStub.play,
    onFallback: () => {
      void connectHLS();
    },
  });

  // Stream controls (uses hlsRef from HLS connection)
  const controls = useStreamControls({
    videoRef: videoRef as React.RefObject<HTMLVideoElement>,
    imageRef: mjpegRef,
    hlsRef,
    updateState: updateState as (u: Record<string, unknown>) => void,
    onPlay,
    onPause,
    onSnapshot,
    onFrame,
    onQualityChange,
  });

  // Native connection (MJPEG, MP4)
  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- intentional manual memoization for stream connection
  const connectNative = useCallback(async () => {
    const video = videoRef.current;
    if (!video) {
      setError('UNKNOWN', 'Elemento de vídeo não encontrado');
      return;
    }
    setStatus('connecting');
    connectionStartRef.current = Date.now();
    clearError();
    video.src = url;
    video.onloadeddata = () => {
      setStatus('connected');
      updateState({
        stats: {
          ...state.stats,
          resolution: { width: video.videoWidth, height: video.videoHeight },
        },
      });
      if (autoPlay) controls.play();
    };
    video.onerror = () => {
      setError('NETWORK_ERROR', video.error?.message);
    };
  }, [
    url,
    videoRef,
    autoPlay,
    setStatus,
    setError,
    clearError,
    updateState,
    state.stats,
    controls,
  ]);

  // Connect
  const connect = useCallback(async () => {
    inicioConexaoRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
    telemetriaRef.current = { started: false, failed: false };
    avisouConectadoRef.current = false;
    switch (protocol) {
      case 'hls':
        await connectHLS();
        break;
      case 'webrtc':
        await connectWhep();
        break;
      case 'mjpeg':
        await connectMjpeg(url);
        break;
      default:
        await connectNative();
        break;
    }
  }, [protocol, connectHLS, connectWhep, connectMjpeg, connectNative, url]);

  useEffect(() => {
    if (state.status !== 'playing') return;
    if (avisouConectadoRef.current) return;
    avisouConectadoRef.current = true;
    onConnect?.();
  }, [state.status, onConnect]);

  useEffect(() => {
    connectRef.current = connect;
  }, [connect]);

  useEffect(() => {
    if (state.status !== 'playing' || telemetriaRef.current.started) return;
    telemetriaRef.current.started = true;
    const video = videoRef.current;
    const agora = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const latenciaMs = inicioConexaoRef.current
      ? Math.round(agora - inicioConexaoRef.current)
      : null;
    void logPreviewEvent({
      eventType: 'started',
      cameraId,
      // latencyMs alimenta a media/P95 de `get_preview_telemetry_summary`;
      // durationMs fica para leitura antiga.
      latencyMs: latenciaMs,
      durationMs: latenciaMs,
      width: video?.videoWidth ?? null,
      height: video?.videoHeight ?? null,
      metadata: { origem: 'player', protocol, qualidade: state.currentQuality },
    });
  }, [state.status, state.currentQuality, cameraId, protocol, videoRef]);

  useEffect(() => {
    const erro = state.error;
    if (!erro || telemetriaRef.current.failed) return;
    telemetriaRef.current.failed = true;
    void logPreviewEvent({
      eventType: 'failed',
      cameraId,
      errorCode: erro.code,
      reason: erro.message,
      metadata: { origem: 'player', protocol, detalhes: erro.details ?? null },
    });
  }, [state.error, cameraId, protocol]);

  // Disconnect
  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- intentional manual memoization for stream teardown
  const disconnect = useCallback(() => {
    destroyHLS();
    closeWhep();
    closeMjpeg();
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.src = '';
      video.load();
    }
    if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
    if (statsIntervalRef.current) clearInterval(statsIntervalRef.current);
    resetState();
    onDisconnect?.();
  }, [videoRef, destroyHLS, closeWhep, closeMjpeg, resetState, onDisconnect, statsIntervalRef]);

  // Reconnect
  const reconnect = useCallback(async () => {
    disconnect();
    updateState({ stats: { ...initialStats } });
    await connect();
  }, [disconnect, connect, updateState]);

  // Auto-connect
  useEffect(() => {
    if (url) connect();
    return () => {
      disconnect();
    };
  }, [url]);

  // Fullscreen monitor
  useEffect(() => {
    const handler = () => updateState({ isFullscreen: !!document.fullscreenElement });
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, [updateState]);

  return {
    videoRef,
    mjpegRef,
    state,
    connect,
    disconnect,
    play: controls.play,
    pause: controls.pause,
    togglePlay: async () => controls.togglePlay(state.isPlaying),
    toggleMute: controls.toggleMute,
    setVolume: controls.setVolume,
    setQuality: controls.setQuality,
    takeSnapshot: controls.takeSnapshot,
    toggleFullscreen: controls.toggleFullscreen,
    reconnect,
    getCurrentFrame: controls.getCurrentFrame,
  };
}

export default useVideoStream;
