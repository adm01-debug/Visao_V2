// E015 (N-212): CameraMap depende deste hook para nao voltar a chamar a edge por POST.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

import { useMapboxToken } from '@/hooks/useMapboxToken';

describe('useMapboxToken', () => {
  beforeEach(() => invoke.mockReset());

  it('pede o token com GET, que e o unico metodo aceito pela funcao', async () => {
    invoke.mockResolvedValue({ data: { token: 'pk.abc' }, error: null });
    const { result } = renderHook(() => useMapboxToken());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(invoke).toHaveBeenCalledWith('get-mapbox-token', { method: 'GET' });
    expect(result.current.token).toBe('pk.abc');
    expect(result.current.error).toBeNull();
  });

  it('mostra o motivo quando a funcao responde erro', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: 'Mapbox token not configured' } });
    const { result } = renderHook(() => useMapboxToken());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.token).toBeNull();
    expect(result.current.error).toBe('Mapbox token not configured');
  });

  it('mostra o erro devolvido no corpo', async () => {
    invoke.mockResolvedValue({ data: { error: 'Rate limit' }, error: null });
    const { result } = renderHook(() => useMapboxToken());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Rate limit');
  });
});
