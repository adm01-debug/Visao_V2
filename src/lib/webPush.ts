/**
 * VISÃO — Web Push (N-051).
 *
 * `public/sw.js` já tinha o handler `push`; faltava a metade do navegador
 * (assinar com `pushManager.subscribe`) e a metade do servidor (edge
 * `push-notify`). Toda a parte chata — conversão de chave, ciclo de vida da
 * assinatura — vive aqui e é testada sem navegador real.
 */

export interface AssinaturaPush {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

/** Chave VAPID em base64url → Uint8Array (formato que `subscribe` exige). */
export function base64UrlParaBytes(base64Url: string): Uint8Array {
  const normalizado = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const preenchido = normalizado + '='.repeat((4 - (normalizado.length % 4)) % 4);
  const binario = typeof atob === 'function' ? atob(preenchido) : '';
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

/** Uma chave VAPID pública válida tem 65 bytes começando em 0x04 (P-256 sem compressão). */
export function chaveVapidValida(publicKey: string | null | undefined): boolean {
  if (!publicKey) return false;
  try {
    const bytes = base64UrlParaBytes(publicKey);
    return bytes.length === 65 && bytes[0] === 0x04;
  } catch {
    return false;
  }
}

/** Assinatura pronta para gravar no banco, ou `null` se o navegador devolveu algo incompleto. */
export function extrairAssinatura(
  subscription: PushSubscription | null | undefined
): AssinaturaPush | null {
  if (!subscription) return null;
  const json = subscription.toJSON();
  const endpoint = json.endpoint ?? subscription.endpoint;
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;
  if (!endpoint || !p256dh || !auth) return null;
  return { endpoint, keys: { p256dh, auth } };
}

/** Duas assinaturas são a mesma inscrição quando apontam para o mesmo endpoint. */
export function mesmaAssinatura(a: AssinaturaPush | null, b: AssinaturaPush | null): boolean {
  return !!a && !!b && a.endpoint === b.endpoint;
}

/**
 * `subscribe` recusa com esta mensagem quando o service worker registrado não
 * tem handler `push` — o sinal de que o `sw.js` não subiu ou é outro arquivo.
 */
export function erroDeAssinaturaSemHandler(erro: unknown): boolean {
  const mensagem = erro instanceof Error ? erro.message : String(erro ?? '');
  return /no active Service Worker|Registration failed|no service worker/i.test(mensagem);
}

export function descreverErroAssinatura(erro: unknown): string {
  if (erroDeAssinaturaSemHandler(erro)) {
    return 'O service worker de push não está ativo. Recarregue a página e tente de novo.';
  }
  if (erro instanceof Error && erro.message) return erro.message;
  return 'Não foi possível assinar as notificações push.';
}
