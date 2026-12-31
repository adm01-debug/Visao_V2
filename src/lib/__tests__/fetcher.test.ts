import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FUNCOES_RASTREADAS, tracedFetch } from '@/lib/fetcher';
import { getGlobalTraceId, setGlobalTraceId } from '@/lib/logger';

const BASE = 'https://x.supabase.co/functions/v1';
const buscar = vi.fn(async () => new Response('{}'));

const cabecalhos = () => {
  const init = (buscar.mock.calls[0] as unknown as [string, RequestInit?])[1];
  return new Headers(init?.headers);
};

describe('tracedFetch', () => {
  beforeEach(() => {
    buscar.mockClear();
    setGlobalTraceId(undefined);
    vi.stubGlobal('fetch', buscar);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('manda o mesmo número que o registro da tela passa a usar, sem perder os outros cabeçalhos', async () => {
    await tracedFetch(`${BASE}/analyze-image`, {
      method: 'POST',
      headers: { Authorization: 'Bearer t' },
    });
    expect(cabecalhos().get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
    expect(cabecalhos().get('x-request-id')).toBe(getGlobalTraceId());
    expect(cabecalhos().get('authorization')).toBe('Bearer t');
  });

  it.each([
    `${BASE}/public-api`,
    `${BASE}/analyze-image-antiga`,
    'https://x.supabase.co/rest/v1/alerts',
  ])('não mexe em %s', async (url) => {
    await tracedFetch(url, { headers: { apikey: 'k' } });
    expect(cabecalhos().has('x-request-id')).toBe(false);
    expect(getGlobalTraceId()).toBeUndefined();
  });

  it.each(FUNCOES_RASTREADAS)('%s lê o número e responde o CORS compartilhado', (funcao) => {
    const fonte = readFileSync(`supabase/functions/${funcao}/index.ts`, 'utf8');
    expect(fonte).toContain("req.headers.get('x-request-id')");
    expect(fonte).toMatch(/from '\.\.\/_shared\/cors\.ts'/);
    expect(fonte).not.toContain('Access-Control-Allow-Headers');
    expect(readFileSync('supabase/functions/_shared/cors.ts', 'utf8')).toContain('x-request-id');
  });
});
