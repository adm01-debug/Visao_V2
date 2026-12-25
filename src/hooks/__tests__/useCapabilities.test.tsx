import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

const rpcMock = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: (...args: unknown[]) => rpcMock(...args) },
}));

const authRef: { user: { id: string } | null } = { user: { id: 'u-1' } };
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: authRef.user }) }));

import { useCapabilities, ALL_CAPABILITIES } from '@/hooks/useCapabilities';
import { CAPABILITIES } from '@/lib/permissions/capabilities';
import { logger } from '@/lib/logger';

const loggerError = logger.error as unknown as ReturnType<typeof vi.fn>;

const KNOWN = CAPABILITIES[0];
const OTHER = CAPABILITIES[1];

describe('useCapabilities', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authRef.user = { id: 'u-1' };
    rpcMock.mockResolvedValue({ data: [KNOWN], error: null });
  });

  it('le as capacidades efetivas do banco via my_capabilities', async () => {
    const { result } = renderHook(() => useCapabilities());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(rpcMock).toHaveBeenCalledWith('my_capabilities');
    expect(result.current.capabilities.has(KNOWN)).toBe(true);
    expect(result.current.can(KNOWN)).toBe(true);
    expect(result.current.can(OTHER)).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('descarta capacidade desconhecida vinda do banco', async () => {
    rpcMock.mockResolvedValue({ data: [KNOWN, 'capacidade.inexistente'], error: null });

    const { result } = renderHook(() => useCapabilities());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.capabilities.has(KNOWN)).toBe(true);
    expect(result.current.capabilities.size).toBe(1);
  });

  it('sem usuario nao chama o banco e conclui sem carregar', async () => {
    authRef.user = null;

    const { result } = renderHook(() => useCapabilities());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(rpcMock).not.toHaveBeenCalled();
    expect(result.current.capabilities.size).toBe(0);
    expect(result.current.error).toBeNull();
  });

  it('falha do RPC nega tudo e reporta erro', async () => {
    rpcMock.mockResolvedValue({ data: null, error: new Error('boom') });

    const { result } = renderHook(() => useCapabilities());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.capabilities.size).toBe(0);
    expect(result.current.can(KNOWN)).toBe(false);
    expect(result.current.error).toBeTruthy();
    expect(loggerError).toHaveBeenCalled();
  });

  it('canAny e canAll compoem o conjunto', async () => {
    rpcMock.mockResolvedValue({ data: [KNOWN, OTHER], error: null });

    const { result } = renderHook(() => useCapabilities());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.canAny(KNOWN, 'nada' as never)).toBe(true);
    expect(result.current.canAny('nada' as never)).toBe(false);
    expect(result.current.canAll(KNOWN, OTHER)).toBe(true);
    expect(result.current.canAll(KNOWN, 'nada' as never)).toBe(false);
  });

  it('refetch recarrega e reflete a nova lista', async () => {
    const { result } = renderHook(() => useCapabilities());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.can(KNOWN)).toBe(true);

    rpcMock.mockResolvedValue({ data: [OTHER], error: null });
    await act(async () => {
      await result.current.refetch();
    });

    expect(rpcMock).toHaveBeenCalledTimes(2);
    expect(result.current.can(KNOWN)).toBe(false);
    expect(result.current.can(OTHER)).toBe(true);
  });

  it('ALL_CAPABILITIES expoe o catalogo completo ao admin', () => {
    expect(ALL_CAPABILITIES).toBe(CAPABILITIES);
    expect(ALL_CAPABILITIES.length).toBeGreaterThan(0);
  });
});
