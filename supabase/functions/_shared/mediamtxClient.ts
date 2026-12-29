/**
 * E143 / N-042 — cliente unico da Control API do MediaMTX.
 *
 * Antes, so o `mediamtx-proxy` sabia falar com a :9997. O `rtsp-preview` precisa
 * do mesmo caminho para abrir (e apagar) o caminho `prev_<id>` do preview RTSP,
 * que antes nunca existia no servidor de video — a URL HLS era devolvida ao
 * navegador e o video nunca aparecia.
 *
 * Segredos da API so existem aqui, no servidor: nada de `VITE_`.
 */

export interface MediamtxConfig {
  url: string;
  user: string;
  pass: string;
}

/** Le a configuracao do ambiente. `null` quando falta qualquer peca. */
export function lerConfigMediamtx(
  env: (chave: string) => string | undefined = (c) => Deno.env.get(c)
): MediamtxConfig | null {
  const url = env('MEDIAMTX_API_URL') ?? '';
  const user = env('MEDIAMTX_API_USER') ?? '';
  const pass = env('MEDIAMTX_API_PASS') ?? '';
  if (!url || !user || !pass) return null;
  return { url: url.replace(/\/+$/, ''), user, pass };
}

/** Fetch autenticado com Basic auth e timeout defensivo contra upstream travado. */
export async function mtxFetch(
  cfg: MediamtxConfig,
  path: string,
  init: RequestInit = {},
  timeoutMs = 8000
): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const auth = 'Basic ' + btoa(`${cfg.user}:${cfg.pass}`);
    return await fetch(cfg.url + path, {
      ...init,
      signal: ctrl.signal,
      headers: { ...(init.headers ?? {}), Authorization: auth },
    });
  } finally {
    clearTimeout(t);
  }
}

export interface ResultadoCaminho {
  ok: boolean;
  status: number;
  motivo?: string;
}

/**
 * Cria o caminho puxando a origem sob demanda (`sourceOnDemand`): a camera so e
 * aberta quando alguem assiste e fecha sozinha 30 s depois do ultimo leitor.
 */
export async function adicionarCaminho(
  cfg: MediamtxConfig,
  nome: string,
  source: string
): Promise<ResultadoCaminho> {
  const r = await mtxFetch(cfg, `/v3/config/paths/add/${nome}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      source,
      sourceOnDemand: true,
      sourceOnDemandCloseAfter: '30s',
    }),
  });
  if (r.ok) return { ok: true, status: r.status };
  const detalhe = await r.text().catch(() => '');
  return { ok: false, status: r.status, motivo: detalhe.slice(0, 200) || 'upstream' };
}

/** Remove o caminho. Ja ausente (404) conta como sucesso: o estado e o desejado. */
export async function removerCaminho(cfg: MediamtxConfig, nome: string): Promise<ResultadoCaminho> {
  const r = await mtxFetch(cfg, `/v3/config/paths/delete/${nome}`, { method: 'DELETE' });
  if (r.ok || r.status === 404) return { ok: true, status: r.status };
  return { ok: false, status: r.status, motivo: 'upstream' };
}
