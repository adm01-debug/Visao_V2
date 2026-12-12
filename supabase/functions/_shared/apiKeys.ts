// N-182: autenticacao por API Key para integradores.
//
// A chave (`vsk_...`) e validada pela RPC `validar_api_key` (service_role,
// hash SHA-256 no banco). Para NAO abrir mao da RLS — o `public-api` tem 49
// consultas que dependem dela para separar um cliente do outro — a chave e
// trocada por uma sessao real do dono (generate_link + verify) e o cliente de
// dados continua sendo criado com essa sessao. Um cliente service_role
// resolveria o login e vazaria dados entre clientes.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

export const PREFIXO_CHAVE = 'vsk_';
// As sessoes emitidas vivem 1h; renovamos um pouco antes para nao pegar
// requisicao no meio da expiracao.
const TTL_SESSAO_MS = 50 * 60 * 1000;

type SessaoEmCache = { accessToken: string; expiraEm: number };
const cacheSessoes = new Map<string, SessaoEmCache>();

export function pareceApiKey(valor: string | null | undefined): boolean {
  return typeof valor === 'string' && valor.trim().startsWith(PREFIXO_CHAVE);
}

// Aceita `X-Api-Key: vsk_...` e `Authorization: Bearer vsk_...` — o SDK
// documentado em docs/SDK.md usa o header Authorization.
export function extrairApiKey(req: Request): string | null {
  const direto = req.headers.get('x-api-key');
  if (pareceApiKey(direto)) return direto!.trim();
  const auth = req.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) {
    const token = auth.slice('Bearer '.length).trim();
    if (pareceApiKey(token)) return token;
  }
  return null;
}

export type ChaveResolvida = {
  keyId: string;
  userId: string;
  accessToken: string;
};

export type FalhaChave = { motivo: string };

function clienteAdmin() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function trocarPorSessao(
  userId: string
): Promise<{ ok: true; accessToken: string } | { ok: false; motivo: string }> {
  const admin = clienteAdmin();

  const { data: usuario, error: erroUsuario } = await admin.auth.admin.getUserById(userId);
  const email = usuario?.user?.email;
  if (erroUsuario || !email) {
    return { ok: false, motivo: 'a chave pertence a um usuario sem e-mail para abrir sessao' };
  }

  const { data: link, error: erroLink } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  });
  const hashed =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (link as any)?.properties?.hashed_token ?? (link as any)?.hashed_token ?? null;
  if (erroLink || !hashed) {
    return { ok: false, motivo: 'nao foi possivel emitir sessao para a chave' };
  }

  const resposta = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'magiclink', token_hash: hashed }),
  });
  if (!resposta.ok) {
    return { ok: false, motivo: 'sessao da chave recusada pelo Auth' };
  }
  const sessao = (await resposta.json()) as { access_token?: string };
  if (!sessao.access_token) {
    return { ok: false, motivo: 'Auth nao devolveu token para a chave' };
  }
  return { ok: true, accessToken: sessao.access_token };
}

export async function resolverApiKey(
  chave: string
): Promise<{ ok: true; chave: ChaveResolvida } | { ok: false; motivo: string }> {
  const admin = clienteAdmin();
  const { data, error } = await admin.rpc('validar_api_key', { _chave: chave });
  if (error) return { ok: false, motivo: 'falha ao validar a chave' };
  if (!data) return { ok: false, motivo: 'chave invalida, revogada ou expirada' };

  const { key_id: keyId, user_id: userId } = data as { key_id: string; user_id: string };
  const emCache = cacheSessoes.get(keyId);
  if (emCache && emCache.expiraEm > Date.now()) {
    return { ok: true, chave: { keyId, userId, accessToken: emCache.accessToken } };
  }

  const sessao = await trocarPorSessao(userId);
  if (!sessao.ok) return { ok: false, motivo: sessao.motivo };

  cacheSessoes.set(keyId, {
    accessToken: sessao.accessToken,
    expiraEm: Date.now() + TTL_SESSAO_MS,
  });
  return { ok: true, chave: { keyId, userId, accessToken: sessao.accessToken } };
}

// Visivel para teste: limpar o cache entre casos.
export function limparCacheDeChaves(): void {
  cacheSessoes.clear();
}
