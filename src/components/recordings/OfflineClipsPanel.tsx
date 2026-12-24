/**
 * VISÃO - Clips pendentes no dispositivo (N-083)
 *
 * Um clip gravado é dado insubstituível: a cena já passou. Quando o upload
 * falha, o blob fica no IndexedDB (ver src/lib/offlineStorage.ts) e aparece
 * aqui para reenvio manual ou automático ao voltar a conexão.
 */
import { useCallback, useEffect, useState } from 'react';
import { CloudOff, RefreshCw, Trash2, Upload } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useClipStorage } from '@/hooks/clip-recorder/useClipStorage';
import { deleteOfflineClip, listOfflineClips, type OfflineClip } from '@/lib/offlineStorage';

interface OfflineClipsPanelProps {
  onUploaded?: () => void;
}

function formatDuracao(segundos: number): string {
  const m = Math.floor(segundos / 60);
  const s = Math.floor(segundos % 60);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function OfflineClipsPanel({ onUploaded }: OfflineClipsPanelProps) {
  const [clips, setClips] = useState<OfflineClip[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [confirmar, setConfirmar] = useState<OfflineClip | null>(null);
  const { flushOfflineClips } = useClipStorage('', '');

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      setClips(await listOfflineClips());
    } catch {
      setClips([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const enviarPendentes = useCallback(async () => {
    setSending(true);
    try {
      const enviados = await flushOfflineClips();
      if (enviados > 0) {
        toast.success(enviados === 1 ? '1 gravação enviada' : `${enviados} gravações enviadas`);
        onUploaded?.();
      } else {
        toast.error('Não foi possível enviar agora. Tente novamente com internet.');
      }
    } finally {
      setSending(false);
      await carregar();
    }
  }, [flushOfflineClips, onUploaded, carregar]);

  const descartar = useCallback(async () => {
    if (!confirmar) return;
    try {
      await deleteOfflineClip(confirmar.id);
      toast.success('Gravação local descartada');
    } catch {
      toast.error('Não foi possível descartar');
    } finally {
      setConfirmar(null);
      await carregar();
    }
  }, [confirmar, carregar]);

  if (loading) {
    return <Skeleton className="h-20 w-full rounded-xl" />;
  }
  if (clips.length === 0) return null;

  return (
    <div className="container pt-4">
      <div className="rounded-xl border border-warning/40 bg-warning/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CloudOff className="h-5 w-5 text-warning" />
            <div>
              <p className="text-sm font-medium text-foreground">
                {clips.length === 1
                  ? '1 gravação neste dispositivo'
                  : `${clips.length} gravações neste dispositivo`}
              </p>
              <p className="text-xs text-muted-foreground">
                Ainda não estão na nuvem. Envie antes de limpar os dados do navegador.
              </p>
            </div>
          </div>
          <Button size="sm" onClick={enviarPendentes} disabled={sending}>
            <Upload className={sending ? 'mr-1 h-4 w-4 animate-pulse' : 'mr-1 h-4 w-4'} />
            {sending ? 'Enviando...' : 'Enviar agora'}
          </Button>
        </div>

        <ul className="mt-3 space-y-2">
          {clips.map((clip) => (
            <li
              key={clip.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/40 bg-card px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm text-foreground">
                  {clip.cameraName || 'Câmera'}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {format(new Date(clip.startTime), "dd/MM 'às' HH:mm", { locale: ptBR })}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDuracao(clip.duration)}
                  {clip.attempts > 0 && ` · ${clip.attempts} tentativa(s) falharam`}
                  {clip.lastError && ` · ${clip.lastError}`}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={enviarPendentes}
                  disabled={sending}
                  aria-label="Reenviar gravação"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setConfirmar(clip)}
                  aria-label="Descartar gravação local"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <AlertDialog open={!!confirmar} onOpenChange={(o) => !o && setConfirmar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Descartar gravação local?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta gravação existe só neste dispositivo e não foi enviada para a nuvem. Descartá-la
              é definitivo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={descartar}>Descartar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default OfflineClipsPanel;
