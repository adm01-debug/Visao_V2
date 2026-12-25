import { supabase } from '@/integrations/supabase/client';

const SNAPSHOT_BUCKET = 'camera-snapshots';
const THUMBNAIL_TTL_SECONDS = 3600;

/**
 * O bucket `camera-snapshots` e privado, entao `getPublicUrl` devolve uma URL
 * que nunca abre e `cameras.thumbnail` ficava com imagem quebrada no cartao.
 * O caminho do objeto e gravado em `cameras.thumbnail` e reassinado aqui.
 */
export function extrairCaminhoDaMiniatura(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = new RegExp(`/${SNAPSHOT_BUCKET}/([^?]+)`).exec(url);
  if (match) return decodeURIComponent(match[1] ?? '');
  // Endereco de outro servidor (logo, imagem externa): nao e do nosso bucket.
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) return null;
  return url.split('?')[0] ?? null;
}

export async function assinarUrlDaMiniatura(
  url: string | null | undefined
): Promise<string | null> {
  const path = extrairCaminhoDaMiniatura(url);
  if (!path) return url ?? null;

  const { data, error } = await supabase.storage
    .from(SNAPSHOT_BUCKET)
    .createSignedUrl(path, THUMBNAIL_TTL_SECONDS);

  if (error || !data?.signedUrl) return url ?? null;
  return data.signedUrl;
}

/** Assina em lote; devolve a lista na mesma ordem de entrada. */
export async function assinarUrlsDaMiniatura<T extends { thumbnail?: string | null }>(
  cameras: T[]
): Promise<T[]> {
  return Promise.all(
    cameras.map(async (camera) =>
      camera.thumbnail
        ? { ...camera, thumbnail: await assinarUrlDaMiniatura(camera.thumbnail) }
        : camera
    )
  );
}
