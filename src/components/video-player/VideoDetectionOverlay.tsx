import { cn } from '@/lib/utils';
import type { Detection } from './types';
import { opacidadeDaIdade, rotuloIdade, type DeteccaoSustentada } from '@/lib/vision/detectionHold';

const severityColors = {
  low: 'border-primary bg-primary/10',
  medium: 'border-warning bg-warning/10',
  high: 'border-warning bg-warning/15',
  critical: 'border-destructive bg-destructive/10 animate-pulse',
};

const typeColors = {
  person: 'border-primary',
  vehicle: 'border-accent',
  object: 'border-primary/70',
  zone: 'border-dashed border-destructive',
};

export interface VideoDetectionOverlayProps {
  detections?: Detection[];
  /** Lista com idade de cada item (hold). Tem precedencia sobre `detections`. */
  sustentadas?: DeteccaoSustentada<Detection>[];
  holdMaxMs?: number;
}

function normalizar(
  detections: Detection[],
  sustentadas?: DeteccaoSustentada<Detection>[]
): DeteccaoSustentada<Detection>[] {
  if (sustentadas && sustentadas.length > 0) return sustentadas;
  return detections.map((leitura) => ({ leitura, idadeMs: 0, sustentada: false }));
}

export function VideoDetectionOverlay({
  detections = [],
  sustentadas,
  holdMaxMs,
}: VideoDetectionOverlayProps) {
  const itens = normalizar(detections, sustentadas);

  return (
    <div className="absolute inset-0 pointer-events-none">
      {itens.map(({ leitura: det, idadeMs, sustentada }) => (
        <div
          key={det.id}
          className={cn(
            'absolute border-2 rounded-sm transition-all duration-200',
            det.severity ? severityColors[det.severity] : typeColors[det.type],
            sustentada && 'border-dashed'
          )}
          style={{
            left: `${det.boundingBox.x}%`,
            top: `${det.boundingBox.y}%`,
            width: `${det.boundingBox.width}%`,
            height: `${det.boundingBox.height}%`,
            opacity: opacidadeDaIdade(idadeMs, holdMaxMs),
          }}
        >
          <div className="absolute -top-6 left-0 bg-background/90 backdrop-blur-sm text-foreground text-xs px-2 py-0.5 rounded whitespace-nowrap flex items-center gap-1">
            <span>{det.label}</span>
            {det.confidence < 1 && (
              <span className="text-muted-foreground">{Math.round(det.confidence * 100)}%</span>
            )}
            {sustentada && (
              <span
                className="text-warning"
                title="Ultima leitura conhecida — a inferencia ainda nao devolveu um resultado novo"
              >
                · {rotuloIdade(idadeMs)}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
