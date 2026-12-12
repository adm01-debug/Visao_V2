// N-182: gestao das chaves de integrador pela UI.
//
// Toda escrita passa pelas RPCs (`criar_api_key`/`revogar_api_key`), que leem o
// dono de `auth.uid()`. O cliente e criado com o JWT do chamador — nada de
// service_role aqui: a RLS de `api_keys` cobre leitura e DELETE do dono.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCors } from '../_shared/cors.ts';
import { securityHeaders } from '../_shared/securityHeaders.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

const COLUNAS = 'id,name,key_prefix,last_used_at,expires_at,revoked_at,created_at,updated_at';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body: unknown, status: number, cors: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, ...securityHeaders(), 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  const preflight = handleCors(req);
  if (preflight) return preflight;
  const cors = getCorsHeaders(req);

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return json({ error: 'unauthorized' }, 401, cors);

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: claims, error: erroClaims } = await supabase.auth.getClaims(
    authHeader.slice('Bearer '.length)
  );
  if (erroClaims || !claims?.claims?.sub) return json({ error: 'unauthorized' }, 401, cors);

  const segmentos = new URL(req.url).pathname.split('/').filter(Boolean);
  const id = segmentos[segmentos.length - 1] ?? '';

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('api_keys')
        .select(COLUNAS)
        .order('created_at', { ascending: false });
      if (error) return json({ error: error.message }, 500, cors);
      return json({ keys: data ?? [] }, 200, cors);
    }

    if (req.method === 'POST') {
      const corpo = (await req.json().catch(() => ({}))) as {
        name?: string;
        expires_at?: string | null;
      };
      const nome = (corpo.name ?? '').trim();
      if (nome.length < 1 || nome.length > 60) {
        return json({ error: 'o nome da chave precisa ter entre 1 e 60 caracteres' }, 400, cors);
      }
      const expira = corpo.expires_at ? new Date(corpo.expires_at) : null;
      if (expira && Number.isNaN(expira.getTime())) {
        return json({ error: 'data de expiracao invalida' }, 400, cors);
      }
      const { data, error } = await supabase.rpc('criar_api_key', {
        _nome: nome,
        _expira_em: expira ? expira.toISOString() : null,
      });
      if (error) return json({ error: error.message }, 400, cors);
      return json({ key: data }, 201, cors);
    }

    if (req.method === 'DELETE' && UUID.test(id)) {
      // Primeiro revoga (mantem a trilha). Se ja estava revogada, o dono pode
      // tira-la da lista — o DELETE e coberto pela policy de dono.
      const { data: revogou, error: erroRevogar } = await supabase.rpc('revogar_api_key', {
        _id: id,
      });
      if (erroRevogar) return json({ error: erroRevogar.message }, 400, cors);
      if (revogou) return json({ revoked: true, deleted: false }, 200, cors);

      const { error: erroDelete, count } = await supabase
        .from('api_keys')
        .delete({ count: 'exact' })
        .eq('id', id)
        .not('revoked_at', 'is', null);
      if (erroDelete) return json({ error: erroDelete.message }, 400, cors);
      if (!count) return json({ error: 'chave nao encontrada' }, 404, cors);
      return json({ revoked: false, deleted: true }, 200, cors);
    }

    return json({ error: 'metodo nao suportado' }, 405, cors);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'erro interno' }, 500, cors);
  }
});
