/**
 * VISÃO — E187: visualização em tela cheia de um canal do NVR.
 *
 * Extraída de `NvrDetailPage`; o modo patrulha (auto-ciclo), a navegação por
 * teclado e a barra de progresso continuam iguais — só o estado vem por props.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, Video, VideoOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { CycleSeconds, NvrChannelRow } from './nvrTypes';

export interface NvrChannelFullscreenProps {
  channel: NvrChannelRow;
  navList: NvrChannelRow[];
  cycleSeconds: CycleSeconds;
  cyclePaused: boolean;
  cycleProgress: number;
  statusBadge: (status: string | null) => ReactNode;
  onCycleSecondsChange: (value: CycleSeconds) => void;
  onToggleCyclePaused: () => void;
  onCyclePausedChange: (paused: boolean) => void;
  onClose: () => void;
  onNavigate: (delta: number) => void;
}

export function NvrChannelFullscreen({
  channel: fullscreenChannel,
  navList,
  cycleSeconds,
  cyclePaused,
  cycleProgress,
  statusBadge,
  onCycleSecondsChange,
  onToggleCyclePaused,
  onCyclePausedChange,
  onClose,
  onNavigate,
}: NvrChannelFullscreenProps) {
  const total = navList.length;
  const curIdx = navList.findIndex((c) => c.id === fullscreenChannel.id);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-4 backdrop-blur"
      role="dialog"
      aria-modal="true"
      aria-label={`Canal ${fullscreenChannel.channel_number ?? ''} em tela cheia`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl aspect-video overflow-hidden rounded-xl border bg-muted shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={() => onCyclePausedChange(true)}
        onMouseLeave={() => onCyclePausedChange(false)}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          {fullscreenChannel.status === 'online' ? (
            <Video className="h-20 w-20 text-muted-foreground/60" aria-hidden />
          ) : (
            <VideoOff className="h-20 w-20 text-destructive/50" aria-hidden />
          )}
        </div>
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <Badge variant="secondary" className="font-mono">
            CH {fullscreenChannel.channel_number ?? '—'}
          </Badge>
          {statusBadge(fullscreenChannel.status)}
          {total > 1 && (
            <Badge variant="outline" className="font-mono text-xs">
              {curIdx + 1}/{total}
            </Badge>
          )}
        </div>
        <div className="absolute top-3 right-3 flex gap-2 items-center">
          {total > 1 && (
            <ToggleGroup
              type="single"
              size="sm"
              value={String(cycleSeconds)}
              onValueChange={(v) => {
                if (!v) return;
                const n = Number(v);
                if (n === 0 || n === 5 || n === 10 || n === 30)
                  onCycleSecondsChange(n as CycleSeconds);
              }}
              aria-label="Auto-ciclo de canais"
              className="bg-background/80 rounded-md"
            >
              <ToggleGroupItem value="0" aria-label="Sem ciclo">
                Off
              </ToggleGroupItem>
              <ToggleGroupItem value="5">5s</ToggleGroupItem>
              <ToggleGroupItem value="10">10s</ToggleGroupItem>
              <ToggleGroupItem value="30">30s</ToggleGroupItem>
            </ToggleGroup>
          )}
          {total > 1 && cycleSeconds > 0 && (
            <>
              <span
                className="inline-flex items-center rounded-md bg-background/80 px-2 py-1 text-xs font-mono tabular-nums text-foreground"
                aria-live="polite"
                title={cyclePaused ? 'Patrulha pausada' : 'Tempo restante até o próximo canal'}
              >
                {cyclePaused
                  ? '⏸ pausado'
                  : `${Math.max(1, Math.ceil(cycleSeconds * (1 - cycleProgress)))}s`}
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={onToggleCyclePaused}
                aria-label={cyclePaused ? 'Retomar modo patrulha' : 'Pausar modo patrulha'}
                title={cyclePaused ? 'Retomar patrulha (P)' : 'Pausar patrulha (P)'}
                className="gap-1"
              >
                {cyclePaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                <span className="hidden sm:inline">{cyclePaused ? 'Retomar' : 'Pausar'}</span>
              </Button>
            </>
          )}

          <Button asChild size="sm" variant="secondary">
            <Link to={`/cameras/${fullscreenChannel.id}`}>Abrir canal</Link>
          </Button>
          <Button size="sm" variant="secondary" onClick={onClose}>
            Fechar
          </Button>
        </div>
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => onNavigate(-1)}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-2 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Canal anterior"
            >
              <ChevronLeft className="h-6 w-6" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => onNavigate(1)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-background/80 p-2 hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Próximo canal"
            >
              <ChevronRight className="h-6 w-6" aria-hidden />
            </button>
          </>
        )}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-background/90 to-transparent p-4 flex items-end justify-between gap-2">
          <p className="text-base font-medium truncate">{fullscreenChannel.name}</p>
          <p className="text-xs text-muted-foreground hidden sm:block">
            ← / → navegar · Esc fechar · C alternar intervalo
            {cycleSeconds > 0
              ? cyclePaused
                ? ' · ciclo pausado (Espaço/P retomar)'
                : ' · Espaço/P pausar · passe o mouse para pausar'
              : ''}
          </p>
        </div>
        {cycleSeconds > 0 && total > 1 && (
          <div
            className="absolute bottom-0 inset-x-0 h-1 bg-primary/80 transition-[width] duration-100 ease-linear"
            style={{ width: `${Math.round((cyclePaused ? 0 : cycleProgress) * 100)}%` }}
            aria-hidden
          />
        )}
      </div>
    </div>
  );
}
