import { supabase } from '@/integrations/supabase/client';

const AVATAR_BUCKET = 'avatars';
const AVATAR_URL_TTL_SECONDS = 3600;

/**
 * O bucket `avatars` e privado, entao `getPublicUrl` devolve uma URL que nunca
 * abre. `profiles.avatar_url` guarda a URL assinada do momento do upload, que
 * expira; esta funcao reassina a partir do caminho guardado nela.
 */
export function extrairCaminhoDoAvatar(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = new RegExp(`/${AVATAR_BUCKET}/([^?]+)`).exec(url);
  if (match) return decodeURIComponent(match[1] ?? '');
  // Sem o prefixo do bucket: ja e o caminho cru (`{user_id}/avatar.ext`).
  if (url.startsWith('http')) return null;
  return url.split('?')[0] ?? null;
}

export async function reassinarUrlDoAvatar(url: string | null | undefined): Promise<string | null> {
  const path = extrairCaminhoDoAvatar(url);
  if (!path) return url ?? null;

  const { data, error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(path, AVATAR_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) return url ?? null;
  return data.signedUrl;
}
