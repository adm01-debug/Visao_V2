import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

type PresenceState = Record<string, Array<Record<string, unknown>>>;

const estado: { atual: PresenceState } = { atual: {} };
const handlers: Record<string, (() => void) | undefined> = {};
let statusCb: ((status: string) => void) | undefined;
const { track, untrack, removeChannel } = vi.hoisted(() => ({
  track: vi.fn().mockResolvedValue('ok'),
  untrack: vi.fn().mockResolvedValue('ok'),
  removeChannel: vi.fn().mockResolvedValue('ok'),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    channel: vi.fn(() => {
      const canal = {
        on: vi.fn((_tipo: string, filtro: { event: string }, cb: () => void) => {
          handlers[filtro.event] = cb;
          return canal;
        }),
        subscribe: vi.fn((cb: (status: string) => void) => {
          statusCb = cb;
          return canal;
        }),
        track,
        untrack,
        presenceState: () => estado.atual,
      };
      return canal;
    }),
    removeChannel,
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({ data: { full_name: 'Ana' } }),
        })),
      })),
    })),
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: { email: 'ana@promo.com' } } }),
    },
  },
}));

import { usePresence } from '../usePresence';

async function conectar() {
  await act(async () => {
    statusCb?.('SUBSCRIBED');
  });
}

describe('usePresence', () => {
  beforeEach(() => {
    estado.atual = {};
    Object.keys(handlers).forEach((k) => delete handlers[k]);
    statusCb = undefined;
    vi.clearAllMocks();
  });

  it('sem usuário logado não se inscreve no canal', () => {
    const { result } = renderHook(() => usePresence(undefined));
    expect(result.current.usuarios).toEqual([]);
    expect(result.current.conectado).toBe(false);
    expect(track).not.toHaveBeenCalled();
  });

  it('ao entrar no canal publica a própria presença', async () => {
    renderHook(() => usePresence('u1'));
    await conectar();
    expect(track).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: 'u1', online_at: expect.any(String) })
    );
  });

  it('conta uma pessoa uma vez mesmo com várias abas', async () => {
    const { result } = renderHook(() => usePresence('u1'));
    await conectar();

    estado.atual = {
      u1: [{ user_id: 'u1', online_at: '2026-01-01T00:00:00Z' }],
      u2: [
        { user_id: 'u2', online_at: '2026-01-01T00:02:00Z' },
        { user_id: 'u2', online_at: '2026-01-01T00:01:00Z' },
      ],
    };
    await act(async () => {
      handlers.sync?.();
    });

    await waitFor(() => expect(result.current.quantidade).toBe(2));
    const u2 = result.current.usuarios.find((u) => u.userId === 'u2');
    expect(u2?.onlineAt).toBe('2026-01-01T00:01:00Z');
  });

  it('remove o canal ao desmontar', async () => {
    const { unmount } = renderHook(() => usePresence('u1'));
    await conectar();
    unmount();
    expect(removeChannel).toHaveBeenCalled();
  });
});
