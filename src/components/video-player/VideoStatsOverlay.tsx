import { Signal, Zap, Activity, Timer } from 'lucide-react';

interface StatsOverlayProps {
  bitrate: number;
  fps: number;
  latency: number;
  resolution: { width: number; height: number };
  droppedFrames: number;
  /** Tempo até a primeira imagem (ms). 0 = ainda não apareceu. */
  firstFrameTime?: number;
}

export function VideoStatsOverlay({
  bitrate,
  fps,
  latency,
  resolution,
  droppedFrames,
  firstFrameTime = 0,
}: StatsOverlayProps) {
  return (
    <div className="absolute top-12 left-3 bg-foreground/70 backdrop-blur-sm rounded-lg p-2 text-xs font-mono text-background space-y-1">
      <div className="flex items-center gap-2">
        <Signal className="w-3 h-3 text-success" />
        <span>{bitrate} kbps</span>
      </div>
      <div className="flex items-center gap-2">
        <Zap className="w-3 h-3 text-warning" />
        <span>{fps} FPS</span>
      </div>
      <div className="flex items-center gap-2">
        <Activity className="w-3 h-3 text-primary" />
        <span>{latency}ms</span>
      </div>
      <div className="text-muted-foreground">
        {resolution.width}x{resolution.height}
      </div>
      {firstFrameTime > 0 && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Timer className="w-3 h-3" />
          <span>1ª imagem: {(firstFrameTime / 1000).toFixed(1)}s</span>
        </div>
      )}
      {droppedFrames > 0 && <div className="text-destructive">Perdidos: {droppedFrames}</div>}
    </div>
  );
}
