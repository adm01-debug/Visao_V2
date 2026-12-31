import { Video, Play, Camera, Eye, MoreHorizontal, Star, StarOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Tables } from '@/integrations/supabase/types';

type MarcasDoClip = Pick<Tables<'video_clips'>, 'is_favorite' | 'is_viewed'>;

export interface VideoClipWithCamera
  extends Omit<Tables<'video_clips'>, keyof MarcasDoClip>, Partial<MarcasDoClip> {
  camera_name: string;
}

/** Banco sem a 20261231194500: as marcas não existem, e a tela não oferece o que não grava. */
export const aceitaMarcas = (clip: VideoClipWithCamera) => clip.is_favorite !== undefined;

interface MarcasMenuItemsProps {
  clip: VideoClipWithCamera;
  onToggleFavorite?: () => void;
  onMarkViewed?: () => void;
}

/** Itens de menu iguais na grade e na lista. */
export function MarcasMenuItems({ clip, onToggleFavorite, onMarkViewed }: MarcasMenuItemsProps) {
  if (!aceitaMarcas(clip)) return null;
  return (
    <>
      <DropdownMenuItem onClick={onToggleFavorite}>
        {clip.is_favorite ? (
          <StarOff className="w-4 h-4 mr-2" />
        ) : (
          <Star className="w-4 h-4 mr-2" />
        )}
        {clip.is_favorite ? 'Tirar das favoritas' : 'Favoritar'}
      </DropdownMenuItem>
      {!clip.is_viewed && (
        <DropdownMenuItem onClick={onMarkViewed}>
          <Eye className="w-4 h-4 mr-2" />
          Marcar como vista
        </DropdownMenuItem>
      )}
    </>
  );
}

export function MarcasBadges({ clip }: { clip: VideoClipWithCamera }) {
  if (!aceitaMarcas(clip)) return null;
  return (
    <>
      {clip.is_favorite && (
        <Star className="w-4 h-4 fill-warning text-warning" role="img" aria-label="Favorita" />
      )}
      {!clip.is_viewed && <Badge className="text-xs">Nova</Badge>}
    </>
  );
}

export function formatClipDuration(seconds: number | null): string {
  if (!seconds) return '0s';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

interface ClipCardProps {
  clip: VideoClipWithCamera;
  isSelected: boolean;
  onSelect: (selected: boolean) => void;
  onPlay: () => void;
  onToggleFavorite?: () => void;
  onMarkViewed?: () => void;
}

export function ClipCard({
  clip,
  isSelected,
  onSelect,
  onPlay,
  onToggleFavorite,
  onMarkViewed,
}: ClipCardProps) {
  return (
    <Card
      className={cn(
        'overflow-hidden transition-all hover:shadow-md group',
        isSelected && 'ring-2 ring-primary'
      )}
    >
      <div className="relative aspect-video bg-foreground cursor-pointer" onClick={onPlay}>
        {clip.thumbnail_url ? (
          <img
            src={clip.thumbnail_url}
            alt={`Clip ${clip.id}`}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-muted">
            <Video className="w-12 h-12 text-muted-foreground" />
          </div>
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-foreground/30 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-12 h-12 rounded-full bg-background/90 flex items-center justify-center">
            <Play className="w-6 h-6 text-foreground ml-1" />
          </div>
        </div>
        <Badge className="absolute bottom-2 right-2 bg-foreground/70 text-background">
          {formatClipDuration(clip.duration)}
        </Badge>
        <div className="absolute bottom-2 left-2 flex items-center gap-1">
          <MarcasBadges clip={clip} />
        </div>
        <div
          className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox checked={isSelected} onCheckedChange={onSelect} className="bg-background/80" />
        </div>
        <Badge variant="secondary" className="absolute top-2 right-2 text-xs">
          {clip.status}
        </Badge>
      </div>
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="font-medium text-sm flex items-center gap-1">
              <Camera className="w-3 h-3 text-muted-foreground" />
              {clip.camera_name}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {format(new Date(clip.start_time), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Mais opções">
                <MoreHorizontal className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onPlay}>
                <Play className="w-4 h-4 mr-2" />
                Reproduzir
              </DropdownMenuItem>
              <MarcasMenuItems
                clip={clip}
                onToggleFavorite={onToggleFavorite}
                onMarkViewed={onMarkViewed}
              />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
