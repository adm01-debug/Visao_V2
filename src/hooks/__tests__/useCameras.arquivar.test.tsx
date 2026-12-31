import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  sonda: { error: null as { code: string } | null },
  apagar: vi.fn(async () => ({ error: null })),
  erro: vi.fn(),
  sucesso: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: { error: h.erro, success: h.sucesso, info: vi.fn() } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'eu' } }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: { invoke: vi.fn(async () => ({ data: null, error: null })) },
    from: () => ({
      select: () => ({
        limit: async () => h.sonda,
        order: () => ({ abortSignal: async () => ({ data: [], error: null }) }),
      }),
      delete: () => ({ eq: h.apagar }),
    }),
  },
}));

import { useCameras } from '../useCameras';

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);
const remover = async () => {
  const { result } = renderHook(() => useCameras(), { wrapper });
  await act(() => result.current.archiveCamera('c1'));
};

beforeEach(() => {
  vi.clearAllMocks();
  h.sonda = { error: null };
});

describe('archiveCamera', () => {
  it('banco que ainda apaga de verdade: recusa e não toca na câmera', async () => {
    h.sonda = { error: { code: '42703' } };
    await remover();
    expect(h.apagar).not.toHaveBeenCalled();
    expect(h.erro).toHaveBeenCalledWith(expect.stringContaining('ainda não está liberado'));
  });

  it('banco que arquiva: remove', async () => {
    await remover();
    expect(h.apagar).toHaveBeenCalledWith('id', 'c1');
    expect(h.sucesso).toHaveBeenCalledWith('Câmera arquivada');
  });
});
