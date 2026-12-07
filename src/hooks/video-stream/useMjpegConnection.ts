/**
 * VISÃO — Conexão de stream MJPEG via `<img>`.
 *
 * `<video src="...mjpeg">` nunca carrega: o MJPEG é `multipart/x-mixed-replace`,
 * não um container de mídia. O `<img>` aceita esse formato e atualiza sozinho a
 * cada parte recebida — é o caminho suportado pelos navegadores.
 */
import { useCallback } from 'react';
import type { StreamStatus } from '@/types/streaming';
import { montarSrcMjpeg, urlRenderizavelEmImg } from '@/lib/mjpeg';

interface UseMjpegConnectionOptions {
  imageRef: React.RefObject<HTMLImageElement | null>;
  setStatus: (status: StreamStatus) => void;
  updateState: (updates: Record<string, unknown>) => void;
  setError: (code: 'NETWORK_ERROR' | 'FORMAT_ERROR', details?: string) => void;
  clearError: () => void;
  onConnect?: () => void;
}

export function useMjpegConnection({
  imageRef,
  setStatus,
  updateState,
  setError,
  clearError,
  onConnect,
}: UseMjpegConnectionOptions) {
  const connectMjpeg = useCallback(
    async (url: string) => {
      const image = imageRef.current;
      if (!image) {
        setError('NETWORK_ERROR', 'Elemento de imagem MJPEG não encontrado');
        return;
      }
      if (!url || !urlRenderizavelEmImg(url)) {
        setError('FORMAT_ERROR', 'MJPEG exige URL http(s)');
        return;
      }
      setStatus('connecting');
      clearError();
      const src = montarSrcMjpeg(url, Date.now());
      image.onload = () => {
        updateState({
          status: 'playing',
          isPlaying: true,
          stats: {
            resolution: { width: image.naturalWidth, height: image.naturalHeight },
          },
        });
        onConnect?.();
      };
      image.onerror = () => setError('NETWORK_ERROR', 'Falha ao abrir o stream MJPEG');
      image.src = src;
    },
    [imageRef, setStatus, updateState, setError, clearError, onConnect]
  );

  const closeMjpeg = useCallback(() => {
    const image = imageRef.current;
    if (!image) return;
    image.onload = null;
    image.onerror = null;
    image.removeAttribute('src');
  }, [imageRef]);

  return { connectMjpeg, closeMjpeg };
}
