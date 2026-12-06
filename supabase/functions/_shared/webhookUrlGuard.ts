// Barreira anti-SSRF do webhook, compartilhada entre `webhook-test` e a
// drenagem da fila de retry (`webhook-retry`). Antes vivia so dentro da edge
// de teste, entao um destino salvo na fila podia apontar para loopback.

/** Só http(s) externo: sem loopback, metadata de nuvem nem faixa privada RFC1918. */
export function urlPermitida(url: URL): { ok: true } | { ok: false; motivo: string } {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, motivo: 'protocolo_nao_http' };
  }
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host === '::1') return { ok: false, motivo: 'host_local' };
  const partes = host.split('.');
  if (partes.length === 4) {
    const a = parseInt(partes[0] ?? '0', 10);
    const b = parseInt(partes[1] ?? '0', 10);
    if (
      a === 127 ||
      a === 10 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return { ok: false, motivo: 'host_privado' };
    }
  }
  return { ok: true };
}

/**
 * Versão por string usada pela fila: devolve o motivo da recusa ou `null`
 * quando o destino pode receber o POST.
 */
export function assertSafeWebhookUrl(valor: string): string | null {
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    return 'url_invalida';
  }
  const veredito = urlPermitida(url);
  return veredito.ok ? null : veredito.motivo;
}
