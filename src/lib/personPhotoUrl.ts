import { supabase } from '@/integrations/supabase/client';

const PERSON_PHOTOS_BUCKET = 'person-photos';
/** Link curto: so o tempo de a tela carregar a imagem. */
const PERSON_PHOTO_TTL_SECONDS = 300;

/**
 * Caminho da foto dentro de `person-photos`.
 *
 * `registered_persons.photo_url` guarda o caminho cru (`{user_id}/{arquivo}`).
 * Cadastro antigo pode ter o endereco completo do Storage; os dois formatos
 * resolvem para o mesmo caminho. Imagem de outro servidor (cadastro pela API)
 * e previa local (`data:`/`blob:`) nao sao do nosso bucket e devolvem `null`.
 */
export function extrairCaminhoDaFoto(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const match = new RegExp(
    `/storage/v1/object/(?:public|sign|authenticated)/${PERSON_PHOTOS_BUCKET}/([^?]+)`
  ).exec(valor);
  if (match) return decodeURIComponent(match[1] ?? '');
  if (/^[a-z][a-z0-9+.-]*:/i.test(valor)) return null;
  return valor.split('?')[0] || null;
}

/**
 * Link assinado para mostrar a foto. Sem permissao ou sem arquivo devolve
 * `null`, e a tela mostra as iniciais — nunca um endereco que nao abre.
 */
export async function assinarUrlDaFoto(valor: string | null | undefined): Promise<string | null> {
  const path = extrairCaminhoDaFoto(valor);
  if (!path) return valor || null;

  const { data, error } = await supabase.storage
    .from(PERSON_PHOTOS_BUCKET)
    .createSignedUrl(path, PERSON_PHOTO_TTL_SECONDS);

  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
