/**
 * E142 / N-033 — credencial de leitura do servidor de video.
 *
 * O `mediamtx.yml` endurecido exige usuario para assistir (`readUsers`), mas o
 * player nao mandava credencial nenhuma: com o servidor fechado todo video
 * daria 401; aberto, qualquer pessoa com o link assistiria. Aqui fica a unica
 * regra que decide QUAL token vai em QUAL dominio — a senha de publicacao da
 * camera nunca passa por este caminho.
 */
import { supabase } from '@/integrations/supabase/client';

/** Header lido pela edge `ingest-auth` (action `read`). */
export const HEADER_TOKEN_LEITURA = 'x-visao-leitura';

export interface JwtLeitura {
  token: string;
  expiraEm: number | null;
}

/**
 * Domino de video aceito: `VITE_VIDEO_AUTH_ORIGINS` (lista separada por virgula,
 * ex.: `https://video.visao.app`). Sem configuracao, nenhum host recebe token —
 * falha fechada, para o token nunca vazar para um host de terceiro embutido.
 */
export function origensDeVideoAceitas(bruto?: unknown): string[] {
  if (typeof bruto !== 'string' || !bruto.trim()) return [];
  return bruto
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      try {
        return new URL(item).origin;
      } catch {
        return '';
      }
    })
    .filter(Boolean);
}

/** `true` quando a URL do stream mora num dominio autorizado a receber o token. */
export function urlPodeReceberToken(streamUrl: string, origens: readonly string[]): boolean {
  if (!streamUrl || origens.length === 0) return false;
  let origem: string;
  try {
    origem = new URL(streamUrl.trim()).origin;
  } catch {
    return false;
  }
  return origens.includes(origem);
}

function expiraEmDoJwt(token: string): number | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  const payload = partes[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/\-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(base64)) as { exp?: unknown };
    return typeof json.exp === 'number' ? json.exp : null;
  } catch {
    return null;
  }
}

/** Token da sessao atual, ou `null` quando nao ha ninguem autenticado. */
export async function obterTokenLeitura(): Promise<JwtLeitura | null> {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return null;
    return { token, expiraEm: expiraEmDoJwt(token) };
  } catch {
    return null;
  }
}

/**
 * Cabecalhos para uma requisicao ao servidor de video. Devolve `{}` quando o
 * host nao esta autorizado ou nao ha sessao — assim a requisicao segue sem
 * credencial e o servidor responde 401, em vez de vazar o token.
 */
export async function cabecalhosDeLeitura(
  streamUrl: string,
  origens: readonly string[]
): Promise<Record<string, string>> {
  if (!urlPodeReceberToken(streamUrl, origens)) return {};
  const jwt = await obterTokenLeitura();
  if (!jwt) return {};
  return { [HEADER_TOKEN_LEITURA]: jwt.token };
}
