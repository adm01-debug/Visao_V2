import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

const grantsRef: { current: unknown[]; error: unknown } = { current: [], error: null };
const rpcMock = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: async () => ({ data: grantsRef.current, error: grantsRef.error }),
      }),
    }),
    rpc: (...args: unknown[]) => rpcMock(...args),
  },
}));

import { useCapabilityGrants } from '@/hooks/useCapabilityGrants';

const row = (over: Record<string, unknown> = {}) => ({
  id: 'g-1',
  user_id: 'u-1',
  capability: 'recordings.export',
  effect: 'allow',
  reason: 'auditoria',
  granted_by: 'admin-1',
  expires_at: '2027-01-01T00:00:00.000Z',
  revoked_at: null,
  created_at: '2026-12-01T00:00:00.000Z',
  ...over,
});

describe('useCapabilityGrants', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    grantsRef.current = [row()];
    grantsRef.error = null;
    rpcMock.mockResolvedValue({ data: true, error: null });
  });

  it('carrega e normaliza as concessoes', async () => {
    const { result } = renderHook(() => useCapabilityGrants());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.grants).toHaveLength(1);
    const g = result.current.grants[0];
    expect(g.id).toBe('g-1');
    expect(g.userId).toBe('u-1');
    expect(g.grantedBy).toBe('admin-1');
    expect(g.expiresAtMs).toBe(new Date('2027-01-01T00:00:00.000Z').getTime());
    expect(g.revokedAtMs).toBeNull();
    expect(g.createdAtMs).toBe(new Date('2026-12-01T00:00:00.000Z').getTime());
    expect(result.current.error).toBeNull();
  });

  it('agrupa por usuario em grantsOf e devolve vazio para quem nao tem', async () => {
    grantsRef.current = [
      row({ id: 'g-1', user_id: 'u-1' }),
      row({ id: 'g-2', user_id: 'u-1', capability: 'cameras.control' }),
      row({ id: 'g-3', user_id: 'u-2', effect: 'deny' }),
    ];

    const { result } = renderHook(() => useCapabilityGrants());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.grantsOf('u-1')).toHaveLength(2);
    expect(result.current.grantsOf('u-1').map((g) => g.id)).toEqual(['g-1', 'g-2']);
    expect(result.current.grantsOf('u-2')).toHaveLength(1);
    expect(result.current.grantsOf('u-2')[0].effect).toBe('deny');
    expect(result.current.grantsOf('nao-existe')).toEqual([]);
  });

  it('grava concessao via RPC grant_capability com ISO 8601', async () => {
    const { result } = renderHook(() => useCapabilityGrants());
    await waitFor(() => expect(result.current.loading).toBe(false));

    const expiresAtMs = Date.UTC(2027, 2, 1, 12, 0, 0);
    let res: { ok: boolean; message: string } = { ok: false, message: '' };
    await act(async () => {
      res = await result.current.createGrant({
        userId: 'u-2',
        capability: 'recordings.export',
        effect: 'allow',
        reason: 'precisa auditar',
        expiresAtMs,
      });
    });

    expect(rpcMock).toHaveBeenCalledWith('grant_capability', {
      _user_id: 'u-2',
      _capability: 'recordings.export',
      _effect: 'allow',
      _reason: 'precisa auditar',
      _expires_at: new Date(expiresAtMs).toISOString(),
    });
    expect(res.ok).toBe(true);
    expect(res.message).toContain('registrada');
  });

  it('traduz o codigo de recusa do banco para PT-BR', async () => {
    const { result } = renderHook(() => useCapabilityGrants());
    await waitFor(() => expect(result.current.loading).toBe(false));

    rpcMock.mockResolvedValue({ data: null, error: new Error('escalation') });
    let res: { ok: boolean; message: string } = { ok: true, message: '' };
    await act(async () => {
      res = await result.current.createGrant({
        userId: 'u-2',
        capability: 'users.grant_capability',
        effect: 'allow',
        reason: 'tentando escalar',
        expiresAtMs: Date.now() + 86400000,
      });
    });

    expect(res.ok).toBe(false);
    expect(res.message).toContain('conceder uma capacidade');
  });

  it('manda o motivo na revogacao e sinaliza quando ja estava revogada', async () => {
    const { result } = renderHook(() => useCapabilityGrants());
    await waitFor(() => expect(result.current.loading).toBe(false));

    rpcMock.mockResolvedValue({ data: true, error: null });
    let res: { ok: boolean; message: string } = { ok: false, message: '' };
    await act(async () => {
      res = await result.current.revokeGrant('g-1', 'fim da auditoria');
    });
    expect(rpcMock).toHaveBeenCalledWith('revoke_capability_grant', {
      _grant_id: 'g-1',
      _reason: 'fim da auditoria',
    });
    expect(res.ok).toBe(true);

    rpcMock.mockResolvedValue({ data: false, error: null });
    await act(async () => {
      res = await result.current.revokeGrant('g-1', '');
    });
    expect(res.message).toContain('j');
  });

  it('falha de leitura zera a lista e reporta erro', async () => {
    grantsRef.error = new Error('rede');

    const { result } = renderHook(() => useCapabilityGrants());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.grants).toEqual([]);
    expect(result.current.error).toBeTruthy();
  });
});
