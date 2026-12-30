/**
 * VISÃO - Sistema de Vigilância Inteligente
 * Componente: VideoStreamPlayer
 *
 * Player de vídeo profissional com suporte a HLS, detecção de IA,
 * reconhecimento facial, análise contínua e gravação de clips.
 */

import { memo, useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  PictureInPicture2,
  Minimize,
  Camera as CameraIcon,
  RefreshCw,
  AlertTriangle,
  Loader2,
  Download,
  Activity,
  Scan,
  Brain,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { usePictureInPicture } from '@/hooks/usePictureInPicture';
import { Slider } from '@/components/ui/slider';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useVideoStream } from '@/hooks/useVideoStream';
import { useMLModels } from '@/hooks/useMLModels';
import { urlEfetivaDoStream } from '@/lib/streamUrl';
import { persistirSnapshot } from '@/lib/snapshotPersist';
import { useToast } from '@/hooks/use-toast';
import { FaceRecognitionOverlay } from './FaceRecognitionOverlay';
import { useStreamFaceDetection } from '@/hooks/useStreamFaceDetection';
import { ClipRecorderControls } from './ClipRecorderControls';
import { AnalysisResultsOverlay } from './AnalysisResultsOverlay';
import { useContinuousAnalysis } from '@/hooks/useContinuousAnalysis';
import { useZonesById } from '@/hooks/zone-detection/matchesRuleZone';
import { useFrameBuffer } from '@/hooks/useFrameBuffer';
import {
  VideoStatusBadge,
  VideoQualitySelector,
  VideoStatsOverlay,
  VideoDetectionOverlay,
} from './video-player';
import type { VideoStreamPlayerProps } from './video-player';
import { useDigitalZoom } from '@/hooks/useDigitalZoom';
import { DigitalZoomOverlay } from './DigitalZoomOverlay';
import { useMotionMasks } from '@/hooks/useMotionMasks';
import { buildFrameMaskPlan } from '@/lib/motionMaskRedaction';
import { captureFrameToDataUrl, type FramePurpose } from '@/lib/frameCapture';
import { useDetectionHold } from '@/hooks/useDetectionHold';
import { useBandwidthMonitor } from '@/hooks/useBandwidthMonitor';

export function VideoStreamPlayer({
  cameraId,
  cameraName,
  location,
  streamUrl,
  protocol = 'hls',
  isLive = true,
  detections = [],
  showStats = false,
  enableFaceDetection = false,
  faceDetectionInterval = 3000,
  height,
  onSnapshot,
  onError,
  onClick,
  className,
  enableContinuousAnalysis = false,
  analysisType = 'security',
  analysisIntervalMs = 15000,
  analysisRules = [],
  saveAnalysisHistory = false,
  onAnalysisAlert,
  onAnalysisResult,
  enableDigitalZoom = false,
  persistDigitalZoom = false,
  onFrameCaptured,
}: VideoStreamPlayerProps) {
  // Hold da ultima deteccao com idade (N-114): o overlay nao pisca quando a
  // inferencia atrasa, mas a idade fica visivel para nao virar leitura fantasma.
  const { toast } = useToast();
  const deteccoesSustentadas = useDetectionHold(detections, true);
  const [showStatsOverlay, setShowStatsOverlay] = useState(showStats);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [faceDetectionActive, setFaceDetectionActive] = useState(enableFaceDetection);
  const [continuousAnalysisActive, setContinuousAnalysisActive] =
    useState(enableContinuousAnalysis);
  // Desligar a análise fora do player tem de parar o player que já está aberto.
  useEffect(() => {
    setContinuousAnalysisActive(enableContinuousAnalysis);
  }, [enableContinuousAnalysis]);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sem URL configurada o player fica vazio de propósito (N-032): substituto
  // de stream de teste dava câmera falsa em painel de produção.
  const url = urlEfetivaDoStream(streamUrl);

  // E145: cada minuto de vídeo assistido vira uma linha de consumo de banda.
  const { recordSample: gravarAmostraBanda } = useBandwidthMonitor();

  // N-032: MJPEG (`multipart/x-mixed-replace`) não carrega em `<video>` — só em `<img>`.
  const ehMjpeg = protocol === 'mjpeg';

  const {
    videoRef,
    mjpegRef,
    state,
    togglePlay,
    toggleMute,
    setVolume,
    setQuality,
    takeSnapshot,
    toggleFullscreen,
    reconnect,
    getCurrentFrame,
  } = useVideoStream({
    url,
    protocol,
    cameraId,
    autoPlay: true,
    enableAudio: false,
    gravarAmostraBanda,
    onError: (error) => onError?.(error.message),
    onSnapshot: (data) => onSnapshot?.(data),
  });

  // N-029: `docs/VIDEO_STREAMING.md:148-158` documentava Picture-in-Picture e
  // nada no codigo implementava. A decisao de o que o botao faz agora vive em
  // `@/lib/pictureInPicture`, testada; aqui so o DOM.
  const pip = usePictureInPicture(videoRef);

  // Onda Shinobi 2 — Digital Zoom (client-side, não afeta stream para IA)
  const digitalZoom = useDigitalZoom({
    cameraId,
    containerRef,
    enabled: enableDigitalZoom,
    persist: persistDigitalZoom,
  });

  // Onda Shinobi 6 — as máscaras de movimento redigem o quadro enviado à IA
  // (`analyze-image`). O buffer de replay continua recebendo o quadro original:
  // a máscara filtra a análise, não a evidência do alerta.
  const { masks: motionMasks } = useMotionMasks(cameraId, {
    enabled: continuousAnalysisActive,
  });
  const motionMaskPlan = useMemo(() => buildFrameMaskPlan(motionMasks), [motionMasks]);

  // Captura do quadro atual: `analysis` sai com as máscaras redigidas (vai para a
  // IA), `replay` sai sem redação (vai para o buffer de evidência de alertas).
  const captureFrame = useCallback(
    (purpose: FramePurpose): string | null => {
      const video = videoRef.current;
      if (!canvasRef.current) canvasRef.current = document.createElement('canvas');
      return captureFrameToDataUrl(video, canvasRef.current, motionMaskPlan, purpose);
    },
    [videoRef, motionMaskPlan]
  );

  const getReplayFrame = useCallback((): string | null => captureFrame('replay'), [captureFrame]);
  const getMaskedFrameForAnalysis = useCallback(
    (): string | null => captureFrame('analysis'),
    [captureFrame]
  );

  // Onda 216 — o quadro redigido também alimenta o pipeline de visão. Sem este
  // repasse, o painel de pipelines nunca veria um pixel e diria "sem leitura".
  const onFrameCapturedRef = useRef(onFrameCaptured);
  onFrameCapturedRef.current = onFrameCaptured;
  useEffect(() => {
    if (state.status !== 'playing' || !onFrameCapturedRef.current) return undefined;
    const id = window.setInterval(() => {
      const video = videoRef.current;
      if (!video) return;
      const imagem = getMaskedFrameForAnalysis();
      if (!imagem) return;
      onFrameCapturedRef.current?.({
        imageData: imagem,
        width: video.videoWidth,
        height: video.videoHeight,
      });
    }, 1_000);
    return () => window.clearInterval(id);
  }, [state.status, getMaskedFrameForAnalysis, videoRef]);

  // Alimenta o buffer circular de frames (para replay curto de alertas).
  // Captura ~2 fps enquanto o vídeo está em playback ativo.
  const { push: pushFrameToBuffer } = useFrameBuffer(cameraId);
  useEffect(() => {
    if (state.status !== 'playing') return undefined;
    const id = window.setInterval(() => {
      const snap = getReplayFrame();
      if (snap) pushFrameToBuffer(snap);
    }, 500);
    return () => window.clearInterval(id);
  }, [state.status, getReplayFrame, pushFrameToBuffer]);

  // Zonas da regra: so busca quando alguma regra da camera depende de zona.
  const hasZoneRules = analysisRules.some((analysisRule) => !!analysisRule.zone_id);
  const { data: zonesById } = useZonesById({ enabled: hasZoneRules });

  // Continuous analysis hook
  const {
    session: analysisSession,
    lastAnalysis,
    isAnalyzing: isAnalysisRunning,
    startAnalysis,
    stopAnalysis,
  } = useContinuousAnalysis({
    cameraId,
    cameraName,
    getFrame: getMaskedFrameForAnalysis,
    getMotionFrame: getCurrentFrame,
    rules: analysisRules,
    zonesById,
    autoStart: false,
    createAlerts: true,
    saveToDatabase: saveAnalysisHistory,
    config: { analysisTypes: [analysisType], interval: analysisIntervalMs },
    onAnalysisComplete: (_camId, result) => onAnalysisResult?.(result),
    onAlertGenerated: (_camId, alert, result) => onAnalysisAlert?.(alert, result),
  });

  useEffect(() => {
    if (continuousAnalysisActive && state.status === 'playing') {
      startAnalysis({ analysisTypes: [analysisType], interval: analysisIntervalMs });
    } else {
      stopAnalysis();
    }
    return () => {
      stopAnalysis();
    };
  }, [continuousAnalysisActive, state.status]);

  // Face detection hook
  const {
    faces: detectedFaces,
    isProcessing: isFaceProcessing,
    error: faceDetectionError,
    start: startFaceDetection,
    stop: stopFaceDetection,
  } = useStreamFaceDetection({
    cameraId,
    detectionIntervalMs: faceDetectionInterval,
    autoStart: faceDetectionActive && state.status === 'playing',
    enableAlertSound: true,
  });

  useEffect(() => {
    if (faceDetectionActive && state.status === 'playing') startFaceDetection();
    else stopFaceDetection();
  }, [faceDetectionActive, state.status, startFaceDetection, stopFaceDetection]);

  // Clock
  const [currentTime, setCurrentTime] = useState('');
  useEffect(() => {
    const updateTime = () => setCurrentTime(new Date().toLocaleTimeString('pt-BR'));
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // ML models (unused but kept for future)
  const { loadModel, isLoading: isMLLoading, isModelLoaded } = useMLModels();
  const [enableMLOverlay, _setEnableMLOverlay] = useState(false);
  useEffect(() => {
    if (enableMLOverlay && !isModelLoaded && !isMLLoading) {
      /* loadModel() */
    }
  }, [enableMLOverlay, isModelLoaded, isMLLoading, loadModel]);

  // Auto-hide controls
  const showControls = () => {
    setControlsVisible(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (state.isPlaying) setControlsVisible(false);
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, []);

  // N-037: o snapshot precisa persistir no cofre de mídia, não só baixar o
  // arquivo. O download continua acontecendo (comportamento anterior) e o
  // envio para `upload-media` roda em paralelo, sem travar a UI.
  const handleSnapshot = () => {
    const data = takeSnapshot();
    if (!data) {
      toast({
        title: 'Não foi possível capturar',
        description: 'A imagem desta fonte não permite captura no navegador.',
        variant: 'destructive',
      });
      return;
    }

    const link = document.createElement('a');
    link.href = data;
    link.download = `snapshot_${cameraId}_${Date.now()}.jpg`;
    link.click();

    void persistirSnapshot(cameraId, data).then((resultado) => {
      if (resultado.status === 'salvo') {
        toast({
          title: 'Imagem salva',
          description: 'A captura foi guardada no histórico da câmera.',
        });
      } else {
        toast({
          title: 'Imagem baixada, mas não salva no histórico',
          description: resultado.motivo,
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <TooltipProvider>
      <div
        ref={containerRef}
        tabIndex={enableDigitalZoom ? 0 : undefined}
        className={cn(
          'relative bg-foreground rounded-xl overflow-hidden group',
          height ? '' : 'aspect-video',
          className
        )}
        style={height ? { height } : undefined}
        onMouseMove={showControls}
        onMouseLeave={() => state.isPlaying && setControlsVisible(false)}
        onClick={onClick}
        onWheel={enableDigitalZoom ? digitalZoom.onWheel : undefined}
        onPointerDown={enableDigitalZoom ? digitalZoom.onPointerDown : undefined}
        onPointerMove={enableDigitalZoom ? digitalZoom.onPointerMove : undefined}
        onPointerUp={enableDigitalZoom ? digitalZoom.onPointerUp : undefined}
        onTouchStart={enableDigitalZoom ? digitalZoom.onTouchStart : undefined}
        onTouchMove={enableDigitalZoom ? digitalZoom.onTouchMove : undefined}
        onTouchEnd={enableDigitalZoom ? digitalZoom.onTouchEnd : undefined}
      >
        {/* Video element */}
        <video
          ref={videoRef}
          className={ehMjpeg ? 'hidden' : 'w-full h-full object-cover will-change-transform'}
          playsInline
          muted={state.isMuted}
          style={
            enableDigitalZoom
              ? { transform: digitalZoom.transform, transformOrigin: 'center center' }
              : undefined
          }
        />

        {/* MJPEG: `<video>` não decodifica multipart/x-mixed-replace */}
        {ehMjpeg && url && (
          <img
            ref={mjpegRef}
            alt={`Stream MJPEG${cameraId ? ` da câmera ${cameraId}` : ''}`}
            className="absolute inset-0 w-full h-full object-contain"
            loading="lazy"
            style={
              enableDigitalZoom
                ? { transform: digitalZoom.transform, transformOrigin: 'center center' }
                : undefined
            }
          />
        )}

        {/* Onda Shinobi 2 — Toolbar de zoom digital */}
        {enableDigitalZoom && state.status === 'playing' && (
          <DigitalZoomOverlay zoom={digitalZoom} />
        )}

        {/* Disconnected placeholder */}
        {state.status === 'disconnected' && (
          <div className="absolute inset-0 flex items-center justify-center bg-secondary">
            <div className="text-center px-4">
              <CameraIcon className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
              <p className="text-muted-foreground">
                {url ? 'Câmera desconectada' : 'Sem URL de stream configurada'}
              </p>
              {!url && (
                <p className="text-xs text-muted-foreground/70 mt-1">
                  Configure o endereço do vídeo em Configurações → Stream.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Loading */}
        {(state.status === 'connecting' || state.status === 'buffering') && (
          <div className="absolute inset-0 flex items-center justify-center bg-foreground/50">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
          </div>
        )}

        {/* Error */}
        {state.status === 'error' && state.error && (
          <div className="absolute inset-0 flex items-center justify-center bg-foreground/80">
            <div className="text-center p-4">
              <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-destructive" />
              <p className="text-foreground font-medium mb-2">Erro de conexão</p>
              <p className="text-sm text-muted-foreground mb-4">{state.error.message}</p>
              {state.error.recoverable && (
                <Button variant="outline" size="sm" onClick={reconnect}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reconectar
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Overlays */}
        {(deteccoesSustentadas.length > 0 || detections.length > 0) && (
          <VideoDetectionOverlay detections={detections} sustentadas={deteccoesSustentadas} />
        )}
        {faceDetectionActive && detectedFaces.length > 0 && (
          <FaceRecognitionOverlay faces={detectedFaces} showLabels showSimilarity animateBoxes />
        )}
        {faceDetectionActive && faceDetectionError && (
          <div
            role="alert"
            className="absolute top-12 left-3 flex items-center gap-2 bg-destructive/90 backdrop-blur-sm rounded-lg px-2 py-1 text-xs text-destructive-foreground"
          >
            <AlertTriangle className="w-3 h-3" />
            <span>{faceDetectionError} — rostos nao classificados ate a lista voltar</span>
          </div>
        )}
        {faceDetectionActive && isFaceProcessing && (
          <div className="absolute top-12 left-3 flex items-center gap-2 bg-foreground/70 backdrop-blur-sm rounded-lg px-2 py-1 text-xs text-background">
            <Scan className="w-3 h-3 animate-pulse text-primary" />
            <span>Detectando...</span>
          </div>
        )}
        {continuousAnalysisActive && analysisSession && (
          <AnalysisResultsOverlay
            lastAnalysis={lastAnalysis}
            session={analysisSession}
            isAnalyzing={isAnalysisRunning}
          />
        )}
        {showStatsOverlay && state.status === 'playing' && (
          <VideoStatsOverlay
            bitrate={state.stats.bitrate}
            fps={state.stats.fps}
            latency={state.stats.latency}
            resolution={state.stats.resolution}
            droppedFrames={state.stats.droppedFrames}
            firstFrameTime={state.stats.firstFrameTime}
          />
        )}

        {/* Scanline effect */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-20">
          <div className="scan-line" />
        </div>

        {/* Header */}
        <div
          className={cn(
            'absolute top-0 left-0 right-0 p-3 bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-300',
            controlsVisible ? 'opacity-100' : 'opacity-0'
          )}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">{cameraName}</h3>
              {location && <p className="text-xs text-foreground/70">{location}</p>}
            </div>
            <div className="flex items-center gap-2">
              <VideoStatusBadge status={state.status} />
              {isLive && state.status === 'playing' && (
                <span className="font-mono text-xs text-background bg-foreground/50 px-2 py-1 rounded">
                  {currentTime}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div
          className={cn(
            'absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent transition-opacity duration-300',
            controlsVisible ? 'opacity-100' : 'opacity-0'
          )}
        >
          <div className="flex items-center gap-2">
            <ControlButton tooltip={state.isPlaying ? 'Pausar' : 'Reproduzir'} onClick={togglePlay}>
              {state.isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </ControlButton>
            <ControlButton
              tooltip={state.isMuted ? 'Ativar som' : 'Silenciar'}
              onClick={toggleMute}
            >
              {state.isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </ControlButton>
            {!state.isMuted && (
              <div className="w-20" onClick={(e) => e.stopPropagation()}>
                <Slider
                  value={[state.volume * 100]}
                  onValueChange={([v]) => setVolume(v! / 100)}
                  max={100}
                  step={1}
                  className="cursor-pointer"
                />
              </div>
            )}

            <div className="flex-1" />

            <ControlButton
              tooltip={faceDetectionActive ? 'Desativar detecção facial' : 'Ativar detecção facial'}
              onClick={() => setFaceDetectionActive((p) => !p)}
              active={faceDetectionActive}
            >
              <Scan className={cn('w-4 h-4', isFaceProcessing && 'animate-pulse')} />
            </ControlButton>
            <ControlButton
              tooltip={
                continuousAnalysisActive
                  ? 'Desativar análise contínua IA'
                  : 'Ativar análise contínua IA'
              }
              onClick={() => setContinuousAnalysisActive((p) => !p)}
              active={continuousAnalysisActive}
            >
              <Brain className={cn('w-4 h-4', isAnalysisRunning && 'animate-pulse')} />
            </ControlButton>
            <ControlButton
              tooltip={pip.rotulo}
              onClick={() => void pip.alternar()}
              active={pip.ativo}
              disabled={pip.desabilitado}
            >
              <PictureInPicture2 className="w-4 h-4" />
            </ControlButton>
            <ControlButton
              tooltip="Estatísticas"
              onClick={() => setShowStatsOverlay((p) => !p)}
              active={showStatsOverlay}
            >
              <Activity className="w-4 h-4" />
            </ControlButton>
            <div onClick={(e) => e.stopPropagation()}>
              <ClipRecorderControls
                cameraId={cameraId}
                cameraName={cameraName}
                streamRef={videoRef}
                compact
                maxDuration={300}
              />
            </div>
            <ControlButton tooltip="Capturar imagem" onClick={handleSnapshot}>
              <Download className="w-4 h-4" />
            </ControlButton>
            <div onClick={(e) => e.stopPropagation()}>
              <VideoQualitySelector
                current={state.currentQuality}
                available={state.availableQualities}
                onChange={setQuality}
              />
            </div>
            <ControlButton
              tooltip={state.isFullscreen ? 'Sair de tela cheia' : 'Tela cheia'}
              onClick={async () => {
                if (!ehMjpeg) {
                  await toggleFullscreen();
                  return;
                }
                const container = containerRef.current;
                if (!container) return;
                if (document.fullscreenElement) await document.exitFullscreen();
                else await container.requestFullscreen();
              }}
            >
              {state.isFullscreen ? (
                <Minimize className="w-4 h-4" />
              ) : (
                <Maximize className="w-4 h-4" />
              )}
            </ControlButton>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}

/** Reusable control button with tooltip */
function ControlButton({
  tooltip,
  onClick,
  active,
  disabled,
  children,
}: {
  tooltip: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            'h-9 w-9 p-0 text-foreground hover:bg-background/20',
            active && 'bg-primary/40'
          )}
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
          aria-label={tooltip}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export default memo(VideoStreamPlayer);
