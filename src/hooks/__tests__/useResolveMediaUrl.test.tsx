import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

const { useResolveMediaUrl } = await import('../useResolveMediaUrl');

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

beforeEach(() => invoke.mockReset());

describe('useResolveMediaUrl', () => {
  it('ready devolve a URL assinada', async () => {
    invoke.mockResolvedValue({
      data: { status: 'ready', tier: 'warm', url: 'https://cdn/x.mp4', expires_in: 300 },
      error: null,
    });
    const { result } = renderHook(() => useResolveMediaUrl(), { wrapper });
    result.current.mutate('asset-1');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(invoke).toHaveBeenCalledWith('resolve-media-url', { body: { asset_id: 'asset-1' } });
    expect(result.current.data).toMatchObject({ status: 'ready', url: 'https://cdn/x.mp4' });
  });

  it('restore_in_progress informa que a recuperação já foi pedida', async () => {
    invoke.mockResolvedValue({
      data: { status: 'restore_in_progress', tier: 'cold', requested_at: '2026-12-29T01:00:00Z' },
      error: null,
    });
    const { result } = renderHook(() => useResolveMediaUrl(), { wrapper });
    result.current.mutate('asset-2');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.status).toBe('restore_in_progress');
  });

  it('restore_initiated devolve a previsão em horas', async () => {
    invoke.mockResolvedValue({
      data: { status: 'restore_initiated', tier: 'cold', eta_hours: 12 },
      error: null,
    });
    const { result } = renderHook(() => useResolveMediaUrl(), { wrapper });
    result.current.mutate('asset-3');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toMatchObject({ status: 'restore_initiated', eta_hours: 12 });
  });

  it('erro do servidor vira mensagem legível', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: { context: { json: async () => ({ error: 'not_found' }) } },
    });
    const { result } = renderHook(() => useResolveMediaUrl(), { wrapper });
    result.current.mutate('asset-4');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ status: 'error', error: 'Arquivo não encontrado.' });
  });

  it('falha de rede sem corpo devolve erro genérico', async () => {
    invoke.mockResolvedValue({ data: null, error: new Error('boom') });
    const { result } = renderHook(() => useResolveMediaUrl(), { wrapper });
    result.current.mutate('asset-5');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.status).toBe('error');
  });
});
