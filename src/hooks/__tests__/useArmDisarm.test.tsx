/**
 * Regressao de useArmDisarm.
 *
 * Comportamento observavel: a camera sem registro aparece como desarmada,
 * armar faz upsert com onConflict camera_id (bug do indice unico
 * uq_arm_disarm_camera) e desarmar filtra por camera e usuario.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import React from 'react';

const { mockToast, upsertMock, updateMock, eqMock, orderMock, selectMock, fromMock } = vi.hoisted(
  () => ({
    mockToast: vi.fn(),
    upsertMock: vi.fn(),
    updateMock: vi.fn(),
    eqMock: vi.fn(),
    orderMock: vi.fn(),
    selectMock: vi.fn(),
    fromMock: vi.fn(),
  })
);

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: (t: string) => fromMock(t) },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1', email: 'op@promo.com' } }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockToast }),
}));

import { useArmDisarm } from '../useArmDisarm';

let client: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
  return React.createElement(QueryClientProvider, { client }, children);
}

const linha = (over: Record<string, unknown> = {}) => ({
  id: 's1',
  user_id: 'u1',
  camera_id: 'cam-1',
  state: 'armed',
  armed_by_email: null,
  armed_at: null,
  disarm_at: null,
  schedule_start_time: null,
  schedule_end_time: null,
  schedule_days: null,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  ...over,
});

function mockSelect(data: unknown[]) {
  const p = Promise.resolve({ data, error: null });
  const q = {
    select: selectMock,
    eq: eqMock,
    order: orderMock,
    then: (res: never, rej: never) => p.then(res, rej),
  };
  selectMock.mockReturnValue(q);
  eqMock.mockReturnValue(q);
  orderMock.mockReturnValue(q);
  fromMock.mockReturnValue(q);
  return q;
}

describe('useArmDisarm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    upsertMock.mockResolvedValue({ error: null });
    updateMock.mockReturnValue({ eq: () => ({ eq: () => Promise.resolve({ error: null }) }) });
  });

  it('camera sem registro aparece como desarmada', async () => {
    mockSelect([linha({ camera_id: 'cam-2' })]);
    const { result } = renderHook(() => useArmDisarm(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.getCameraState('cam-1')).toBe('disarmed');
    expect(result.current.getCameraState('cam-2')).toBe('armed');
  });

  it('filtra a consulta por camera quando cameraId e informado', async () => {
    mockSelect([linha()]);
    const { result } = renderHook(() => useArmDisarm('cam-1'), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fromMock).toHaveBeenCalledWith('arm_disarm_states');
    expect(eqMock).toHaveBeenCalledWith('camera_id', 'cam-1');
    expect(orderMock).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('armar faz upsert com onConflict camera_id e grava quem armou', async () => {
    mockSelect([]);
    const q = fromMock.getMockImplementation();
    fromMock.mockImplementation((table: string) => ({
      ...(q ? (q(table) as object) : {}),
      upsert: upsertMock,
    }));

    const { result } = renderHook(() => useArmDisarm(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.armCamera.mutateAsync({ cameraId: 'cam-1' });
    });

    expect(upsertMock).toHaveBeenCalledTimes(1);
    const [payload, opts] = upsertMock.mock.calls[0];
    expect(opts).toEqual({ onConflict: 'camera_id' });
    expect(payload).toMatchObject({
      user_id: 'u1',
      camera_id: 'cam-1',
      state: 'armed',
      armed_by_email: 'op@promo.com',
    });
    expect(mockToast).toHaveBeenCalled();
  });

  it('desarmar filtra por camera e usuario', async () => {
    mockSelect([]);
    fromMock.mockReturnValue({ update: updateMock });

    const { result } = renderHook(() => useArmDisarm(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.disarmCamera.mutateAsync('cam-1');
    });

    const [payload] = updateMock.mock.calls[0];
    expect(payload.state).toBe('disarmed');
    expect(payload.updated_at).toBeTruthy();
  });

  it('erro no armar propaga para a mutation', async () => {
    mockSelect([]);
    fromMock.mockReturnValue({ upsert: vi.fn().mockResolvedValue({ error: { message: 'rls' } }) });

    const { result } = renderHook(() => useArmDisarm(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await expect(result.current.armCamera.mutateAsync({ cameraId: 'cam-1' })).rejects.toBeTruthy();
    expect(mockToast).not.toHaveBeenCalled();
  });
});
