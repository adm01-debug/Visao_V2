/**
 * VISÃO - persistência do snapshot ao vivo (N-037)
 *
 * O botão de captura do player só baixava o arquivo. Aqui a mesma imagem é
 * enviada para a edge `upload-media`, que grava no bucket `camera-snapshots`
 * e registra em `media_assets` (checksum, retenção e purga já existentes).
 * Sem storage válido, degrada para apenas o download local.
 */
import { supabase } from '@/integrations/supabase/client';

const BUCKET = 'camera-snapshots';

export type ResultadoPersistencia =
  { status: 'salvo'; url: string; objectKey: string } | { status: 'falhou'; motivo: string };

/** Converte o data URL do canvas em Blob. Retorna null para entrada inválida. */
export function dataUrlParaBlob(dataUrl: string | null | undefined): Blob | null {
  if (!dataUrl) return null;
  const match = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(dataUrl.trim());
  const mime = match?.[1];
  const base64 = match?.[2];
  if (!mime || !base64) return null;
  try {
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

/** Nome do arquivo enviado: estável dentro do mesmo timestamp. */
export function nomeDoArquivo(cameraId: string, agora: Date): string {
  return `snapshot_${cameraId}_${agora.getTime()}.jpg`;
}

/** Traduz o erro da edge numa mensagem curta para o operador. */
export function erroDoUpload(erro: unknown): string {
  const texto =
    erro instanceof Error ? erro.message : typeof erro === 'string' ? erro : 'falha_upload';
  if (/no_session|401|unauthorized/i.test(texto)) return 'sessão expirada';
  if (/rate|429/i.test(texto)) return 'muitas capturas em pouco tempo';
  if (/size|10\s?mb|413/i.test(texto)) return 'imagem grande demais';
  if (/checksum|integrity/i.test(texto)) return 'imagem corrompida';
  return texto.slice(0, 120) || 'falha ao salvar';
}

/**
 * Envia o snapshot para o cofre de mídia. Nunca lança: a captura do usuário
 * não pode quebrar por causa do salvamento.
 */
export async function persistirSnapshot(
  cameraId: string,
  dataUrl: string,
  agora: Date = new Date()
): Promise<ResultadoPersistencia> {
  const blob = dataUrlParaBlob(dataUrl);
  if (!blob) return { status: 'falhou', motivo: 'imagem inválida' };

  try {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session?.access_token) return { status: 'falhou', motivo: 'sessão expirada' };

    const form = new FormData();
    form.append('file', new File([blob], nomeDoArquivo(cameraId, agora), { type: blob.type }));
    form.append('type', 'snapshot');
    form.append('camera_id', cameraId);
    form.append('captured_at', agora.toISOString());

    const { data, error } = await supabase.functions.invoke('upload-media', { body: form });
    if (error) return { status: 'falhou', motivo: erroDoUpload(error) };

    const objectKey = (data as { object_key?: string } | null)?.object_key;
    if (!objectKey) return { status: 'falhou', motivo: 'resposta sem object_key' };

    const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(objectKey);
    const url = pub?.publicUrl ?? '';
    if (!url) return { status: 'falhou', motivo: 'URL pública indisponível' };
    return { status: 'salvo', url, objectKey };
  } catch (e) {
    return { status: 'falhou', motivo: erroDoUpload(e) };
  }
}
