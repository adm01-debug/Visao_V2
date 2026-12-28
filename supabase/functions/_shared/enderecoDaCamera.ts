import { urlPermitida } from './webhookUrlGuard.ts';

/**
 * A função roda na nuvem: endereço da rede interna não leva à câmera. Confere a URL já montada,
 * e não o texto digitado, para valer o destino que a chamada teria de fato.
 */
export function recusaPorEndereco(url: string): { error: string; hint: string } | null {
  let destino: URL;
  try {
    destino = new URL(url);
  } catch {
    return { error: 'invalid_endpoint', hint: 'Confira o endereço e a porta da câmera.' };
  }
  if (urlPermitida(destino).ok && !destino.hostname.startsWith('0.')) return null;
  return {
    error: 'private_host_blocked',
    hint: 'Esse endereço é da rede interna e a nuvem não chega até ele. Use o endereço externo da câmera ou o Agente Local.',
  };
}
