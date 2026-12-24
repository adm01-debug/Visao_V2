/**
 * Regressao de useApiKeys (N-182).
 *
 * Comportamento observavel: toda chamada leva o bearer token da sessao, falha
 * sem sessao, erro da edge vira mensagem legivel, e o limite de 10 chaves conta
 * apenas chaves realmente utilizaveis (nem revogadas, nem expiradas).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import React from 'react';

const { getSessionMock, fetchMock } = vi.hoisted(() => ({
  getSessionMock: vi.fn(),
  fetchMock: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { auth: { getSession: getSessionMock } },
}));

import { useApiKeys, LIMITE_CHAVES_ATIVAS, endpointDaApi } from '../useApiKeys';
import type { ApiKeyRow } from '../useApiKeys';

let client: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return React.createElement(QueryClientProvider, { client }, children);
}

const chave = (over: Partial<ApiKeyRow> = {}): ApiKeyRow => ({
  id: 'k1',
  name: 'Integracao',
  key_prefix: 'vis_abc',
  last_used_at: null,
  expires_at: null,
  revoked_at: null,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  ...over,
});

function ok(body: unknown) {
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(body) });
}

describe('useApiKeys', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client = new QueryClient({
      defaultOptions: { queries: { retry: false, retryDelay: 0 } },
    });
    getSessionMock.mockResolvedValue({ data: { session: { access_token: 'tok-123' } } });
    globalThis.fetch = fetchMock as never;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('envia o bearer token da sessao na listagem', async () => {
    ok({ keys: [chave()] });

    const { result } = renderHook(() => useApiKeys(), { wrapper });
    await waitFor(() => expect(result.current.carregando).toBe(false));

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/functions/v1/api-keys');
    expect((init as RequestInit).headers).toMatchObject({ Authorization: 'Bearer tok-123' });
    expect(result.current.chaves).toHaveLength(1);
  });

  it('sem sessao falha com mensagem de sessao expirada', async () => {
    getSessionMock.mockResolvedValue({ data: { session: null } });

    const { result } = renderHook(() => useApiKeys(), { wrapper });

    await waitFor(() => expect(result.current.erro).toBeTruthy());
    expect(result.current.erro?.message).toContain('sess');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('erro da edge vira mensagem legivel', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 403,
      json: () => Promise.resolve({ error: 'limite de chaves atingido' }),
    });

    const { result } = renderHook(() => useApiKeys(), { wrapper });

    await waitFor(() => expect(result.current.erro).toBeTruthy());
    expect(result.current.erro?.message).toBe('limite de chaves atingido');
  });

  it('erro sem corpo usa o status HTTP', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error('sem json')),
    });

    const { result } = renderHook(() => useApiKeys(), { wrapper });

    await waitFor(() => expect(result.current.erro).toBeTruthy());
    expect(result.current.erro?.message).toBe('falha (500)');
  });

  it('contabiliza apenas chaves ativas: ignora revogadas e expiradas', async () => {
    ok({
      keys: [
        chave({ id: 'a' }),
        chave({ id: 'b', revoked_at: '2026-12-10T00:00:00Z' }),
        chave({ id: 'c', expires_at: '2020-01-01T00:00:00Z' }),
        chave({ id: 'd', expires_at: '2099-01-01T00:00:00Z' }),
      ],
    });

    const { result } = renderHook(() => useApiKeys(), { wrapper });
    await waitFor(() => expect(result.current.carregando).toBe(false));

    expect(result.current.chaves).toHaveLength(4);
    expect(result.current.ativas).toBe(2);
    expect(result.current.limiteAtingido).toBe(false);
  });

  it('limiteAtingido liga ao chegar em LIMITE_CHAVES_ATIVAS', async () => {
    ok({ keys: Array.from({ length: LIMITE_CHAVES_ATIVAS }, (_, i) => chave({ id: `k${i}` })) });

    const { result } = renderHook(() => useApiKeys(), { wrapper });
    await waitFor(() => expect(result.current.carregando).toBe(false));

    expect(result.current.ativas).toBe(LIMITE_CHAVES_ATIVAS);
    expect(result.current.limiteAtingido).toBe(true);
  });

  it('criar retorna a chave em claro uma unica vez', async () => {
    ok({ keys: [] });
    const { result } = renderHook(() => useApiKeys(), { wrapper });
    await waitFor(() => expect(result.current.carregando).toBe(false));

    const respostaCriar = {
      key: { id: 'k9', key: 'vis_secreta', key_prefix: 'vis_sec', name: 'Nova', expires_at: null },
    };
    fetchMock.mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(init.method === 'POST' ? respostaCriar : { keys: [] }),
      })
    );

    const criada = await result.current.criar.mutateAsync({ name: 'Nova', expiresAt: null });

    expect(criada.key).toBe('vis_secreta');
    const criarCall = fetchMock.mock.calls.find(
      (c: [string, RequestInit]) => c[1].method === 'POST'
    );
    expect(JSON.parse((criarCall![1] as RequestInit).body as string)).toEqual({
      name: 'Nova',
      expires_at: null,
    });
  });

  it('revogar chama DELETE com o id no caminho', async () => {
    ok({ keys: [] });
    const { result } = renderHook(() => useApiKeys(), { wrapper });
    await waitFor(() => expect(result.current.carregando).toBe(false));

    fetchMock.mockImplementation((_url: string, init: RequestInit) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve(
            init.method === 'DELETE' ? { revoked: true, deleted: false } : { keys: [] }
          ),
      })
    );

    await result.current.revogar.mutateAsync('k1');

    const [url, init] = fetchMock.mock.calls.find(
      (c: [string, RequestInit]) => c[1].method === 'DELETE'
    )!;
    expect(url).toContain('/api-keys/k1');
    expect((init as RequestInit).method).toBe('DELETE');
  });

  it('endpointDaApi aponta para public-api', () => {
    expect(endpointDaApi()).toContain('/functions/v1/public-api');
  });
});
