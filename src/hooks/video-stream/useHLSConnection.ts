/**
 * VISÃO - HLS Connection Handler (lazy-loaded hls.js)
 */
import { useCallback, useRef } from 'react';
import { cabecalhosDeLeitura, origensDeVideoAceitas } from '@/lib/leituraVideo';
import type HlsType from 'hls.js';
import { StreamQuality, StreamConfig } from '@/types/streaming';
import { getHls } from '@/lib/lazyHls';
import { qualidadesDisponiveis, rotuloDeAltura } from '@/lib/streamQuality';

export interface UseHLSConnectionOptions {
  url: string;
  videoRef: React.RefObject<HTMLVideoElement>;
  bufferLength?: number;
  reconnection?: StreamConfig['reconnection'];
  autoPlay?: boolean;
  setStatus: (status: string) => void;
  setError: (code: string, details?: string, recoverable?: boolean) => void;
  clearError: () => void;
  updateState: (updates: Record<string, unknown>) => void;
  updateStats: () => void;
  play: () => Promise<void>;
  onQualityChange?: (quality: StreamQuality) => void;
  onReconnect: () => void;
  connectionStartRef: React.MutableRefObject<number>;
  /** E145: recebe o tamanho de cada fragmento carregado, para medir a banda. */
  onFragmentLoaded?: (bytes: number) => void;
  /** Ref compartilhado para o stats/controles consumirem a mesma instancia HLS */
  externalHlsRef?: React.MutableRefObject<HlsType | null>;
}

export function useHLSConnection(options: UseHLSConnectionOptions) {
  const {
    url,
    videoRef,
    bufferLength = 30,
    reconnection,
    autoPlay = true,
    setStatus,
    setError,
    clearError,
    updateState,
    updateStats,
    play,
    onQualityChange,
    onReconnect,
    connectionStartRef,
    externalHlsRef,
    onFragmentLoaded,
  } = options;

  // Ref, e nao dependencia do connect: trocar o callback nao pode derrubar o video.
  const onFragmentLoadedRef = useRef(onFragmentLoaded);
  onFragmentLoadedRef.current = onFragmentLoaded;

  const internalHlsRef = useRef<HlsType | null>(null);
  const hlsRef = externalHlsRef ?? internalHlsRef;

  const connectHLS = useCallback(async () => {
    const video = videoRef.current;
    if (!video) {
      setError('UNKNOWN', 'Elemento de vídeo não encontrado');
      return;
    }

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setStatus('connecting');
    connectionStartRef.current = Date.now();
    clearError();

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      setStatus('connected');
      if (autoPlay) await play();
      return;
    }

    // Dynamically load hls.js
    const Hls = await getHls();

    if (!Hls.isSupported()) {
      setError('FORMAT_ERROR', 'Navegador não suporta HLS');
      return;
    }

    // E142/N-033: o MediaMTX endurecido exige credencial para ler o stream.
    // O token so vai para os dominios listados em VITE_VIDEO_AUTH_ORIGINS.
    const origensVideo = origensDeVideoAceitas(import.meta.env.VITE_VIDEO_AUTH_ORIGINS);

    // O hls.js 1.7 espera a promessa de `xhrSetup` antes de abrir e enviar a
    // requisicao: `open()` aqui e o mesmo que ele faria depois (o `send` segue
    // no `openAndSendXhr`), e assim o cabecalho sai antes do envio.
    const cabecalhosVideo = await cabecalhosDeLeitura(url, origensVideo);

    const hls = new Hls({
      xhrSetup: async (xhr, _url) => {
        xhr.open('GET', url, true);
        for (const [chave, valor] of Object.entries(cabecalhosVideo)) {
          xhr.setRequestHeader(chave, valor);
        }
      },
      enableWorker: true,
      lowLatencyMode: true,
      backBufferLength: bufferLength,
      maxBufferLength: bufferLength * 2,
      maxMaxBufferLength: bufferLength * 4,
      manifestLoadingMaxRetry: reconnection?.maxAttempts || 3,
      manifestLoadingRetryDelay: reconnection?.delayMs || 1000,
      levelLoadingMaxRetry: reconnection?.maxAttempts || 3,
      fragLoadingMaxRetry: reconnection?.maxAttempts || 3,
    });

    hlsRef.current = hls;

    hls.on(Hls.Events.MEDIA_ATTACHED, () => {});

    hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
      // N-035: rótulo pela altura real do nível (4K deixa de aparecer como 1080p).
      const qualities = qualidadesDisponiveis(data.levels.map((level) => level.height));
      updateState({ status: 'connected', availableQualities: qualities });
      if (autoPlay) play();
    });

    hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
      const level = hls.levels[data.level];
      if (level) {
        const quality: StreamQuality = rotuloDeAltura(level.height) ?? 'auto';
        updateState({ currentQuality: quality });
        onQualityChange?.(quality);
      }
    });

    hls.on(Hls.Events.ERROR, (_, data) => {
      if (data.fatal) {
        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            setError('NETWORK_ERROR', data.details);
            if (reconnection?.enabled) onReconnect();
            break;
          case Hls.ErrorTypes.MEDIA_ERROR:
            setError('FORMAT_ERROR', data.details);
            hls.recoverMediaError();
            break;
          default:
            setError('PROTOCOL_ERROR', data.details, false);
            break;
        }
      }
    });

    hls.on(Hls.Events.FRAG_BUFFERED, () => {
      updateStats();
    });

    // E145: tamanho real de cada segmento baixado — a banda da tela vem daqui.
    hls.on(Hls.Events.FRAG_LOADED, (_, data) => {
      const bytes = data.frag?.stats?.total;
      if (typeof bytes === 'number') onFragmentLoadedRef.current?.(bytes);
    });

    hls.loadSource(url);
    hls.attachMedia(video);
  }, [
    url,
    videoRef,
    autoPlay,
    bufferLength,
    reconnection,
    setStatus,
    setError,
    clearError,
    updateState,
    onQualityChange,
    updateStats,
    play,
    onReconnect,
    connectionStartRef,
  ]);

  const destroyHLS = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }, []);

  return { hlsRef, connectHLS, destroyHLS };
}
