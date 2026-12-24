/**
 * VISÃO — Streams MJPEG (multipart/x-mixed-replace).
 *
 * Navegador não reproduz MJPEG em `<video>`: o `<video>` recebe o multipart,
 * não acha um container de mídia e dispara `error`. Quem sabe renderizar MJPEG
 * é o `<img>`. Por isso o player trata esse protocolo à parte (N-032).
 */

/** Acrescenta um nonce na URL para forçar o navegador a abrir nova conexão. */
export function montarSrcMjpeg(url: string, nonce: number): string {
  const limpa = url.trim();
  if (!limpa) return '';
  if (/_ts=\d+/.test(limpa)) return limpa.replace(/_ts=\d+/, `_ts=${nonce}`);
  if (/[?&]$/.test(limpa)) return `${limpa}_ts=${nonce}`;
  const separador = limpa.includes('?') ? '&' : '?';
  return `${limpa}${separador}_ts=${nonce}`;
}

/** Um endereço MJPEG é sempre HTTP(S) — RTSP/arquivo não é renderizável em `<img>`. */
export function urlRenderizavelEmImg(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}
