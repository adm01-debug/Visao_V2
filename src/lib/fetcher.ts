import { setGlobalTraceId } from './logger';

/**
 * Funções do servidor que registram `x-request-id` e o aceitam no CORS (`_shared/cors.ts`).
 * Para as demais o cabeçalho não vai: o navegador recusaria a chamada inteira.
 */
export const FUNCOES_RASTREADAS = [
  'analyze-image',
  'analyze-license-plate',
  'compare-faces',
  'delete-my-account',
  'detect-behavior',
  'detect-faces',
  'send-alert-notification',
  'send-telegram',
] as const;

const DESTINO = /\/functions\/v1\/([a-z0-9-]+)(?:[/?#]|$)/;

/**
 * `fetch` do cliente do Supabase. Cria o identificador que liga o registro da tela ao do
 * servidor: o que o `logger` escrever depois leva o mesmo número, até a próxima chamada ou
 * a troca de página (`TraceIdManager`).
 */
export const tracedFetch: typeof fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  const funcao = DESTINO.exec(url)?.[1];
  if (!funcao || !(FUNCOES_RASTREADAS as readonly string[]).includes(funcao)) {
    return fetch(input, init);
  }
  const traceId = crypto.randomUUID();
  setGlobalTraceId(traceId);
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : {}));
  headers.set('x-request-id', traceId);
  return fetch(input, { ...init, headers });
};
