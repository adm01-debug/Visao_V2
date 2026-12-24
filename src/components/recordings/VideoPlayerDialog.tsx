import { useCallback, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  PictureInPicture2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import type { VideoClipWithCamera } from './ClipCard';
import { formatClipDuration } from './ClipCard';
import { downloadUrl } from '@/lib/clipStorageUrls';
import { usePictureInPicture } from '@/hooks/usePictureInPicture';

interface VideoPlayerDialogProps {
  clip: VideoClipWithCamera | null;
  isOpen: boolean;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

export function VideoPlayerDialog({
  clip,
  isOpen,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: VideoPlayerDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duracao, setDuracao] = useState(0);
  const pip = usePictureInPicture(videoRef);

  // Os tres controles abaixo estavam MORTOS. `isPlaying` e `isMuted` eram
  // passados como `autoPlay`/`muted` no JSX: mudar `autoPlay` depois da
  // montagem nao faz nada, entao "Pausar" nao pausava. E o Slider nao tinha
  // `onValueChange`: era barra de progresso que nao arrastava. Agora os tres
  // mexem no elemento de verdade.
  const alternarPlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) void v.play().catch(() => setIsPlaying(false));
    else v.pause();
  }, []);

  const alternarMudo = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setIsMuted(v.muted);
  }, []);

  const buscar = useCallback(
    (valores: number[]) => {
      const v = videoRef.current;
      const pct = valores[0];
      if (!v || pct === undefined || !Number.isFinite(duracao) || duracao <= 0) return;
      v.currentTime = (pct / 100) * duracao;
      setProgress(pct);
    },
    [duracao]
  );

  if (!clip) return null;

  const handleDownload = async () => {
    if (!clip.file_url) return;
    const ok = await downloadUrl(clip.file_url, `clip_${clip.id}.webm`);
    if (!ok) toast.error('Não foi possível baixar o clip');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl p-0 overflow-hidden">
        <div className="flex flex-col">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle className="flex items-center gap-2">
              <Camera className="w-5 h-5" />
              {clip.camera_name}
            </DialogTitle>
            <DialogDescription>
              {format(new Date(clip.start_time), "dd 'de' MMMM 'de' yyyy 'às' HH:mm:ss", {
                locale: ptBR,
              })}{' '}
              • {formatClipDuration(clip.duration)}
            </DialogDescription>
          </DialogHeader>
          <div className="relative aspect-video bg-foreground mt-4">
            <video
              ref={videoRef}
              src={clip.file_url || undefined}
              className="w-full h-full"
              autoPlay
              muted={isMuted}
              controls={false}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onLoadedMetadata={(e) => setDuracao((e.target as HTMLVideoElement).duration)}
              onTimeUpdate={(e) => {
                const v = e.target as HTMLVideoElement;
                if (Number.isFinite(v.duration) && v.duration > 0) {
                  setProgress((v.currentTime / v.duration) * 100);
                }
              }}
            />
            {hasPrev && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute left-4 top-1/2 -translate-y-1/2 text-background bg-foreground/50 hover:bg-foreground/70"
                onClick={onPrev}
                aria-label="Anterior"
              >
                <ChevronLeft className="w-6 h-6" />
              </Button>
            )}
            {hasNext && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-background bg-foreground/50 hover:bg-foreground/70"
                onClick={onNext}
                aria-label="Próximo"
              >
                <ChevronRight className="w-6 h-6" />
              </Button>
            )}
          </div>
          <div className="p-4 space-y-2">
            <Slider
              value={[progress]}
              max={100}
              step={0.1}
              onValueChange={buscar}
              className="cursor-pointer"
              aria-label="Posição do clipe"
            />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={alternarPlay}
                  aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
                >
                  {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={alternarMudo}
                  aria-label={isMuted ? 'Ativar som' : 'Silenciar'}
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => void pip.alternar()}
                  disabled={pip.desabilitado}
                  aria-label={pip.rotulo}
                  title={pip.rotulo}
                >
                  <PictureInPicture2 className="w-5 h-5" />
                </Button>
              </div>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
