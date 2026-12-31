/**
 * CameraCard - Premium camera card with streaming, overlays and controls
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  WifiOff,
  Circle,
  MoreHorizontal,
  Settings,
  Trash2,
  MapPin,
  AlertTriangle,
  ScanFace,
  Clock,
  Brain,
} from 'lucide-react';
import { HighlightText } from '@/components/HighlightText';
import { VideoStreamPlayer } from '@/components/VideoStreamPlayer';
import { CameraPlaceholder } from './CameraPlaceholder';
import { ClipRecorderControls } from '@/components/ClipRecorderControls';
import { FaceRecognitionOverlay } from '@/components/FaceRecognitionOverlay';
import { ZoneOverlay } from '@/components/ZoneOverlay';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { CameraData, CameraStats, ViewMode } from './types';
import type { DbRule } from '@/types/rules';

interface CameraCardProps {
  camera: CameraData;
  stats?: CameraStats;
  isSelected: boolean;
  viewMode: ViewMode;
  onSelect: () => void;
  onExpand: () => void;
  onSettings: () => void;
  onRemove: () => void;
  enableContinuousAnalysis?: boolean;
  /** Liga e desliga a análise contínua por IA desta câmera. */
  onToggleIa?: () => void;
  analysisRules?: DbRule[];
  /** Texto da busca, para destacar onde ele aparece no nome e no local. */
  searchQuery?: string;
}

export function CameraCard({
  camera,
  stats,
  isSelected,
  viewMode,
  onSelect,
  onExpand,
  onSettings,
  onRemove,
  enableContinuousAnalysis,
  onToggleIa,
  analysisRules,
  searchQuery = '',
}: CameraCardProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [showOverlays, _setShowOverlays] = useState(true);

  const isOnline = camera.status !== 'offline';
  const isCompact = viewMode === 'grid-4x4' || viewMode === 'list';

  const statusBadgeClass = cn(
    'text-[10px] font-medium px-2 py-0.5 backdrop-blur-sm',
    camera.status === 'alert'
      ? 'bg-destructive/15 text-destructive border-destructive/25 animate-pulse'
      : isOnline
        ? 'bg-success/15 text-success border-success/20'
        : 'bg-muted/80 text-muted-foreground border-border'
  );

  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-all duration-300 cursor-pointer group border-border/50',
        'hover:shadow-lg hover:-translate-y-1 hover:border-primary/30 hover:shadow-primary/[0.04]',
        isSelected && 'ring-2 ring-primary/50',
        !isOnline && 'saturate-50 border-border/40'
      )}
      onClick={onSelect}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      {/* Video/Thumbnail */}
      <div
        className={cn(
          'relative bg-surface-sunken',
          viewMode === 'list' ? 'aspect-video max-w-[200px]' : 'aspect-video'
        )}
      >
        {isOnline && camera.thumbnail ? (
          <>
            <VideoStreamPlayer
              cameraId={camera.id}
              protocol="hls"
              cameraName={camera.name}
              enableContinuousAnalysis={enableContinuousAnalysis}
              analysisRules={analysisRules}
              saveAnalysisHistory
            />
            {showOverlays && (
              <>
                <ZoneOverlay zones={[]} showLabels={!isCompact} showStats={!isCompact} />
                <FaceRecognitionOverlay
                  faces={[]}
                  showLabels={!isCompact}
                  showSimilarity={!isCompact}
                />
              </>
            )}
          </>
        ) : camera.thumbnail ? (
          <img
            src={camera.thumbnail}
            alt={camera.name}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <CameraPlaceholder isOnline={isOnline} compact={isCompact} />
        )}

        {/* Status Badge */}
        <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant="outline" className={statusBadgeClass}>
                {isOnline ? (
                  camera.status === 'alert' ? (
                    <>
                      <Circle className="w-2 h-2 mr-1 fill-current" /> ALERTA
                    </>
                  ) : (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-success mr-1.5 inline-block animate-pulse" />
                      Online
                    </>
                  )
                ) : (
                  <>
                    <WifiOff className="w-3 h-3 mr-1" />
                    Offline
                  </>
                )}
              </Badge>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[220px] text-center">
              <p className="text-xs">
                {camera.status === 'alert'
                  ? 'Câmera detectou uma situação de alerta que requer atenção imediata'
                  : isOnline
                    ? 'Câmera operando normalmente e transmitindo em tempo real'
                    : 'Câmera desconectada ou sem comunicação com o servidor'}
              </p>
            </TooltipContent>
          </Tooltip>
          {enableContinuousAnalysis && isOnline && (
            <Badge variant="secondary" className="text-[10px] px-2 py-0.5 gap-1">
              <Brain className="w-3 h-3" aria-hidden="true" />
              IA ligada
            </Badge>
          )}
        </div>

        {/* Controls Overlay */}
        <div
          className={cn(
            'absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent',
            'opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200'
          )}
        >
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-foreground/90 hover:text-foreground hover:bg-background/15 rounded-lg"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPlaying(!isPlaying);
                }}
                aria-label={isPlaying ? 'Pausar transmissão' : 'Reproduzir transmissão'}
                aria-pressed={isPlaying}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-foreground/90 hover:text-foreground hover:bg-background/15 rounded-lg"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMuted(!isMuted);
                }}
                aria-label={isMuted ? 'Ativar som' : 'Silenciar áudio'}
                aria-pressed={isMuted}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </Button>
              {onToggleIa && (
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'h-7 w-7 text-foreground/90 hover:text-foreground hover:bg-background/15 rounded-lg',
                    enableContinuousAnalysis &&
                      'bg-primary text-primary-foreground hover:bg-primary/90'
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleIa();
                  }}
                  aria-label={`Análise por IA em ${camera.name}`}
                  aria-pressed={Boolean(enableContinuousAnalysis)}
                >
                  <Brain className="w-4 h-4" />
                </Button>
              )}
            </div>
            <div className="flex items-center gap-1">
              <ClipRecorderControls cameraId={camera.id} cameraName={camera.name} compact />
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-foreground/90 hover:text-foreground hover:bg-background/15 rounded-lg"
                onClick={(e) => {
                  e.stopPropagation();
                  onExpand();
                }}
                aria-label={`Expandir câmera ${camera.name}`}
              >
                <Maximize2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Info */}
      {viewMode !== 'grid-4x4' && (
        <CardContent className="p-3.5">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <h3 className="font-semibold text-sm truncate text-foreground">
                <HighlightText text={camera.name} highlight={searchQuery} />
              </h3>
              {camera.location && (
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    <HighlightText text={camera.location} highlight={searchQuery} />
                  </span>
                </p>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button
                  aria-label="Ação"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 -mr-2 text-muted-foreground hover:text-foreground"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onExpand}>
                  <Maximize2 className="w-4 h-4 mr-2" />
                  Expandir
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onSettings}>
                  <Settings className="w-4 h-4 mr-2" />
                  Configurações
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to={`/cameras/${camera.id}/status`} onClick={(e) => e.stopPropagation()}>
                    <Activity className="w-4 h-4 mr-2" />
                    Ver status
                  </Link>
                </DropdownMenuItem>
                {onToggleIa && (
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleIa();
                    }}
                  >
                    <Brain className="w-4 h-4 mr-2" />
                    {enableContinuousAnalysis ? 'Desligar IA' : 'Ligar IA'}
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove();
                  }}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Remover
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {!isCompact && stats && (
            <div className="flex items-center gap-3 mt-2.5 text-xs text-muted-foreground">
              {stats.alertsToday > 0 && (
                <span className="flex items-center gap-1 text-severity-medium">
                  <AlertTriangle className="w-3 h-3" />
                  {stats.alertsToday}
                </span>
              )}
              {stats.peopleDetected > 0 && (
                <span className="flex items-center gap-1">
                  <ScanFace className="w-3 h-3" />
                  {stats.peopleDetected}
                </span>
              )}
              {camera.last_activity && (
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDistanceToNow(new Date(camera.last_activity), {
                    addSuffix: true,
                    locale: ptBR,
                  })}
                </span>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}
