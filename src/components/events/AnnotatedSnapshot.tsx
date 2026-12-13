/**
 * Snapshot de evento com as detecções desenhadas por cima.
 *
 * `src/lib/snapshotAnnotator.ts` foi escrito como núcleo puro (Wave 41) e ficou
 * sem consumidor: o pipeline grava a caixa de cada detecção, mas nada desenhava
 * essa caixa na imagem salva. Este componente fecha a ligação — converte a
 * caixa normalizada (0..1) que o `process-frame` grava para pixel e chama
 * `annotateFrame`.
 */
import { useEffect, useRef, useState } from 'react';
import { annotateFrame, toPixelBoxes, type NormalizedBox } from '@/lib/snapshotAnnotator';

interface AnnotatedSnapshotProps {
  imageUrl?: string | null;
  boxes: readonly (Partial<NormalizedBox> | null | undefined)[];
  alt: string;
  className?: string;
}

export function AnnotatedSnapshot({ imageUrl, boxes, alt, className }: AnnotatedSnapshotProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [desenhadas, setDesenhadas] = useState(0);

  useEffect(() => {
    if (!imageUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    setFalhou(false);
    setDesenhadas(0);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      if (!width || !height) {
        setFalhou(true);
        return;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setFalhou(true);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      setDesenhadas(annotateFrame(ctx, { width, height }, toPixelBoxes(boxes, { width, height })));
    };
    img.onerror = () => setFalhou(true);
    img.src = imageUrl;
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [imageUrl, boxes]);

  if (!imageUrl) {
    return (
      <div
        className={`flex items-center justify-center bg-muted text-[10px] text-muted-foreground ${className ?? ''}`}
      >
        Sem snapshot
      </div>
    );
  }

  if (falhou || boxes.length === 0) {
    return <img src={imageUrl} alt={alt} className={className} loading="lazy" />;
  }

  return (
    <canvas
      ref={canvasRef}
      className={className}
      role="img"
      aria-label={
        desenhadas > 0 ? `${alt} — ${desenhadas} detecção(ões) destacada(s)` : alt
      }
    />
  );
}

export default AnnotatedSnapshot;
