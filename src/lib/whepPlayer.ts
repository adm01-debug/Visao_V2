/**
 * Cliente WHEP (WebRTC-HTTP Egress Protocol) — contrato puro, sem DOM.
 *
 * N-027 da auditoria: o tipo de protocolo `'webrtc'` existia em
 * `types/streaming.ts` e `useMediaMTX.ts` montava a URL base do WebRTC, mas
 * não havia cliente nenhum — `grep -rn "RTCPeerConnection\|/whep" src` dava 0.
 * Câmera configurada como `webrtc` caía no player nativo e não tocava.
 *
 * Este módulo isola a parte decidível (montar o endpoint, ler os servidores
 * ICE, classificar a falha) para que o hook e os testes compartilhem a mesma
 * regra. MediaMTX serve WHEP em `http://host:8889/<path>/whep`.
 */

/** Sufixo do endpoint de sessão WHEP publicado pelo MediaMTX. */
export const SUFIXO_WHEP = '/whep';

/** STUN público é necessário para ICE funcionar fora de localhost. */
export const ICE_SERVIDORES_PADRAO: RTCIceServer[] = [{ urls: 'stun:stun.l.google.com:19302' }];

export interface EntradaEndpointWhep {
  /** URL que a UI já tem da câmera (HLS, RTSP público ou o próprio endpoint). */
  streamUrl: string;
  /** `VITE_MEDIAMTX_WEBRTC_URL` — base do WebRTC do MediaMTX, quando configurada. */
  baseWebrtc?: string | null;
}

const PROTOCOLO_HTTP = /^https?:\/\//i;
const HOST_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

/** Remove barra final e o sufixo `/whep`; devolve `null` para base inválida. */
export function normalizarBaseWhep(base?: string | null): string | null {
  if (typeof base !== 'string') return null;
  let limpa = base.trim();
  if (!limpa || !PROTOCOLO_HTTP.test(limpa)) return null;
  limpa = limpa
    .replace(/\/+$/, '')
    .replace(/\/whep$/i, '')
    .replace(/\/+$/, '');
  return limpa || null;
}

/** `true` quando a base aponta para loopback (valor de desenvolvimento). */
export function baseEhLocal(base: string): boolean {
  try {
    const url = new URL(base);
    return HOST_LOCAL.test(url.host);
  } catch {
    return false;
  }
}

/**
 * Extrai o caminho do stream a partir da URL da câmera.
 *
 * Aceita as três formas que a UI produz: `https://host/cam1/index.m3u8`,
 * `http://host:8889/cam1` e `rtsp://host:8554/cam1`. Descarta o nome de
 * arquivo (contém ponto) e mantém no máximo dois segmentos.
 */
function caminhoBruto(streamUrl: string): string {
  try {
    return decodeURI(new URL(streamUrl.trim()).pathname);
  } catch {
    const semProtocolo = streamUrl.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    const barra = semProtocolo.indexOf('/');
    return barra >= 0 ? semProtocolo.slice(barra) : '';
  }
}

export function caminhoDoStream(streamUrl: string): string | null {
  if (typeof streamUrl !== 'string' || !streamUrl.trim()) return null;
  const caminho = caminhoBruto(streamUrl);
  const segmentos = caminho.split('/').filter(Boolean);
  if (!segmentos.length) return null;
  const ultimoSegmento = segmentos[segmentos.length - 1];
  if (ultimoSegmento && /\.[a-z0-9]{2,5}$/i.test(ultimoSegmento)) segmentos.pop();
  if (!segmentos.length) return null;
  return segmentos.slice(-2).join('/');
}

/** Base derivada da própria URL do stream (`origin`), quando possível. */
function baseDerivadaDoStream(streamUrl: string): string | null {
  try {
    const url = new URL(streamUrl.trim());
    return PROTOCOLO_HTTP.test(url.origin) ? url.origin : null;
  } catch {
    return null;
  }
}

/**
 * Monta o endpoint WHEP da câmera.
 *
 * Regras, nesta ordem:
 * 1. URL que já termina em `/whep` é usada como está.
 * 2. `baseWebrtc` configurada e **não** loopback vence (é o host do WebRTC).
 * 3. Caso contrário, deriva a base do `origin` da URL do stream — é o caso do
 *    proxy reverso, em que HLS e WHEP saem do mesmo domínio.
 * 4. Base loopback só é usada quando o próprio stream também é loopback; em
 *    produção ela é o `localhost:8889` de desenvolvimento e não serve.
 */
export function montarEndpointWhep(entrada: EntradaEndpointWhep): string | null {
  const streamUrl = typeof entrada.streamUrl === 'string' ? entrada.streamUrl.trim() : '';
  if (!streamUrl) return null;
  if (new RegExp(`${SUFIXO_WHEP}$`, 'i').test(streamUrl)) return streamUrl;

  const caminho = caminhoDoStream(streamUrl);
  if (!caminho) return null;

  const baseConfigurada = normalizarBaseWhep(entrada.baseWebrtc);
  const baseDoStream = baseDerivadaDoStream(streamUrl);
  const streamEhLocal =
    !!baseDoStream && baseDerivadaDoStream(streamUrl) !== null && baseEhLocal(baseDoStream);

  const base =
    baseConfigurada && (!baseEhLocal(baseConfigurada) || streamEhLocal)
      ? baseConfigurada
      : baseDoStream;
  if (!base) return null;
  return `${base}/${caminho}${SUFIXO_WHEP}`;
}

/**
 * Lê `VITE_WEBRTC_ICE_SERVERS` (JSON array no formato do `RTCIceServer`).
 * Entrada ausente, inválida ou sem nenhum servidor válido cai no STUN padrão —
 * nunca devolve lista vazia, porque ICE sem STUN não conecta fora de localhost.
 */
export function lerIceServers(bruto?: string | null): RTCIceServer[] {
  const padrao = ICE_SERVIDORES_PADRAO.map((s) => ({ ...s }));
  if (typeof bruto !== 'string' || !bruto.trim()) return padrao;
  let lista: unknown;
  try {
    lista = JSON.parse(bruto);
  } catch {
    return padrao;
  }
  if (!Array.isArray(lista)) return padrao;
  const validos: RTCIceServer[] = [];
  for (const item of lista) {
    if (!item || typeof item !== 'object') continue;
    const servidor = item as Record<string, unknown>;
    const urls = servidor.urls;
    const urlValida =
      typeof urls === 'string'
        ? urls.trim().length > 0
        : Array.isArray(urls) && urls.every((u) => typeof u === 'string' && u.trim().length > 0);
    if (!urlValida) continue;
    const normalizado: RTCIceServer = { urls: urls as string | string[] };
    if (typeof servidor.username === 'string') normalizado.username = servidor.username;
    if (typeof servidor.credential === 'string') normalizado.credential = servidor.credential;
    validos.push(normalizado);
  }
  return validos.length ? validos : padrao;
}

export type FalhaWhep = 'credencial' | 'stream_ausente' | 'negociacao' | 'servidor' | 'rede';

/** Traduz o status HTTP do POST `/whep` na causa que a UI consegue explicar. */
export function classificarFalhaWhep(status?: number | null): FalhaWhep {
  if (typeof status !== 'number' || Number.isNaN(status)) return 'rede';
  if (status === 401 || status === 403) return 'credencial';
  if (status === 404) return 'stream_ausente';
  if (status >= 500) return 'servidor';
  if (status >= 400) return 'negociacao';
  return 'rede';
}

/** Mensagem exibida no player quando o WHEP falha e o HLS assume. */
export function mensagemDeFalhaWhep(falha: FalhaWhep): string {
  switch (falha) {
    case 'credencial':
      return 'WebRTC recusou a credencial do stream. Reproduzindo em HLS.';
    case 'stream_ausente':
      return 'O servidor WebRTC não tem esse stream publicado. Reproduzindo em HLS.';
    case 'negociacao':
      return 'O servidor WebRTC recusou a negociação (SDP). Reproduzindo em HLS.';
    case 'servidor':
      return 'O servidor WebRTC respondeu com erro. Reproduzindo em HLS.';
    case 'rede':
    default:
      return 'Servidor WebRTC inacessível. Reproduzindo em HLS.';
  }
}
