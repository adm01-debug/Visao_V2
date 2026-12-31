/**
 * VISÃO - Clip Storage (Supabase upload/delete)
 *
 * Usa o bucket privado `camera-clips` com path `{user_id}/{camera_id}/...`
 * (padrão de produção das edges upload-media/resolve-media-url e do
 * useFirstSnapshot). URLs de leitura via createSignedUrl (privado/RLS).
 */
import { useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { RecordedClip } from './types';
import {
  saveOfflineClip,
  listOfflineClips,
  deleteOfflineClip,
  initOfflineDB,
  type OfflineClip,
} from '@/lib/offlineStorage';

const BUCKET = 'camera-clips';
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;
const storagePaths = new Map<string, { video: string; thumbnail?: string }>();

export function useClipStorage(cameraId: string, cameraName: string) {
  const saveClip = useCallback(
    async (
      clip: RecordedClip
    ): Promise<{ id: string; url: string; thumbnailUrl?: string } | null> => {
      let offlineId: string | null = null;
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        // N-083: o blob vai para o disco do navegador ANTES do upload. Sem
        // isso, uma queda de rede no meio da gravacao fazia o clip (que ja
        // existe, ja foi filmado) sumir junto com a aba — o aviso "gravacao
        // local" mentia, porque nada era persistido.
        offlineId = `offline-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        try {
          await saveOfflineClip({
            id: offlineId,
            cameraId,
            cameraName,
            userId: user.id,
            startTime: clip.startTime.toISOString(),
            endTime: clip.endTime.toISOString(),
            duration: clip.duration,
            mimeType: clip.mimeType,
            blob: clip.blob,
            thumbnailBlob: clip.thumbnailBlob,
            createdAt: Date.now(),
            attempts: 0,
          });
        } catch {
          // Sem espaco/IndexedDB indisponivel: segue pelo caminho antigo, que
          // tenta a nuvem direto, em vez de derrubar a gravacao.
          offlineId = null;
        }

        const ts = Date.now();
        const fileName = `${user.id}/${cameraId}/${ts}_clip.webm`;
        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(fileName, clip.blob, { contentType: clip.mimeType, cacheControl: '3600' });
        if (uploadError) throw uploadError;

        const { data: urlData, error: urlErr } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(fileName, SIGNED_URL_TTL_SECONDS);
        if (urlErr) throw urlErr;
        if (!urlData?.signedUrl) throw new Error('no_signed_url');

        let thumbnailUrl: string | undefined;
        let thumbPath: string | undefined;
        if (clip.thumbnailBlob) {
          thumbPath = `${user.id}/${cameraId}/${ts}_thumb.jpg`;
          const { error: thumbError } = await supabase.storage
            .from(BUCKET)
            .upload(thumbPath, clip.thumbnailBlob, { contentType: 'image/jpeg' });
          if (!thumbError) {
            const { data: thumbUrlData, error: thumbUrlErr } = await supabase.storage
              .from(BUCKET)
              .createSignedUrl(thumbPath, SIGNED_URL_TTL_SECONDS);
            if (!thumbUrlErr && thumbUrlData?.signedUrl) thumbnailUrl = thumbUrlData.signedUrl;
          }
        }

        const { data: clipRecord, error: dbError } = await supabase
          .from('video_clips')
          .insert({
            camera_id: cameraId,
            user_id: user.id,
            start_time: clip.startTime.toISOString(),
            end_time: clip.endTime.toISOString(),
            duration: clip.duration,
            file_url: urlData.signedUrl,
            thumbnail_url: thumbnailUrl,
            // N-089: a URL assinada vence em 7 dias; sem o path o arquivo
            // vencido nao pode mais ser apagado do bucket.
            storage_path: fileName,
            thumbnail_storage_path: thumbPath ?? null,
            status: 'completed',
          })
          .select()
          .single();
        if (dbError) throw dbError;

        storagePaths.set(clipRecord.id, { video: fileName, thumbnail: thumbPath });
        // Subiu: a copia local perde a razao de existir.
        if (offlineId) void deleteOfflineClip(offlineId).catch(() => undefined);
        toast.success('Gravação salva');
        return { id: clipRecord.id, url: urlData.signedUrl, thumbnailUrl };
      } catch (_error) {
        if (offlineId) {
          toast.warning('Sem conexão: gravação guardada neste dispositivo');
        } else {
          toast.error('Erro ao salvar gravação');
        }
        return null;
      }
    },
    [cameraId]
  );

  const deleteClip = useCallback(async (clipId: string): Promise<boolean> => {
    try {
      const paths = storagePaths.get(clipId);
      if (paths) {
        const { error: delErr } = await supabase.storage
          .from(BUCKET)
          .remove([paths.video, ...(paths.thumbnail ? [paths.thumbnail] : [])]);
        if (delErr) throw delErr;
        storagePaths.delete(clipId);
      }
      // O gatilho trg_aa_arquivar_no_lugar_de_excluir converte este DELETE em arquivo.
      const { error } = await supabase.from('video_clips').delete().eq('id', clipId);
      if (error) throw error;
      toast.success('Gravação arquivada');
      return true;
    } catch {
      toast.error('Erro ao arquivar gravação');
      return false;
    }
  }, []);

  const downloadClip = useCallback(
    (clip: RecordedClip) => {
      const a = document.createElement('a');
      a.href = clip.url;
      a.download = `${cameraName}_${clip.startTime.toISOString().replace(/[:.]/g, '-')}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success('Download iniciado');
    },
    [cameraName]
  );

  /** Reenvia os clips que ficaram no dispositivo (N-083). */
  const flushOfflineClips = useCallback(async (): Promise<number> => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;
    await initOfflineDB().catch(() => null);
    const pendentes = await listOfflineClips().catch(() => [] as OfflineClip[]);
    let enviados = 0;
    for (const item of pendentes) {
      const url = URL.createObjectURL(item.blob);
      try {
        const result = await saveClip({
          blob: item.blob,
          url,
          mimeType: item.mimeType,
          startTime: new Date(item.startTime),
          endTime: new Date(item.endTime),
          duration: item.duration,
          fileSize: item.blob.size,
          thumbnailBlob: item.thumbnailBlob,
          metadata: {
            cameraId: item.cameraId,
            cameraName: item.cameraName,
            triggerType: 'manual',
          },
        });
        if (result) {
          await deleteOfflineClip(item.id).catch(() => undefined);
          enviados += 1;
        }
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    return enviados;
  }, [saveClip]);

  // Ao voltar a conexao, os clips guardados sobem sozinhos. Se falhar, o
  // registro continua no IndexedDB e o usuario reenvia pela tela de Gravacoes.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => {
      void flushOfflineClips();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [flushOfflineClips]);

  return { saveClip, deleteClip, downloadClip, flushOfflineClips };
}
