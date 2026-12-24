import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

// Cadeia de query do Supabase: cada chamada devolve o proprio builder.
const fromMock = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => fromMock(...args),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

import { useFaceRecognitionAlerts } from '../useFaceRecognitionAlerts';
import { toast } from 'sonner';

function builder(result: { data?: unknown; error?: unknown } = { data: [] }) {
  const chain: Record<string, unknown> = {};
  const self = () => chain;
  chain.select = self;
  chain.eq = self;
  chain.update = self;
  chain.insert = vi.fn(() => Promise.resolve(result));
  chain.then = (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return chain;
}

const baseOptions = { cameraId: 'cam-1', cameraName: 'Portaria' };

describe('useFaceRecognitionAlerts', () => {
  beforeEach(() => {
    fromMock.mockReset();
    vi.mocked(toast.error).mockClear();
    vi.mocked(toast.success).mockClear();
  });

  it('reconhecimento desconhecido nao dispara alerta nem notificacao', async () => {
    fromMock.mockReturnValue(builder());
    const onBlacklist = vi.fn();
    const onVIP = vi.fn();
    const { result } = renderHook(() =>
      useFaceRecognitionAlerts({
        ...baseOptions,
        onBlacklistDetected: onBlacklist,
        onVIPDetected: onVIP,
      })
    );

    let event: Awaited<ReturnType<typeof result.current.processRecognition>> | undefined;
    await act(async () => {
      event = await result.current.processRecognition({} as never, null);
    });

    expect(event?.status).toBe('unknown');
    expect(event?.alertCreated).toBe(false);
    expect(event?.notificationSent).toBe(false);
    expect(onBlacklist).not.toHaveBeenCalled();
    expect(onVIP).not.toHaveBeenCalled();
  });

  it('pessoa na blacklist dispara o callback e marca alertCreated', async () => {
    fromMock.mockReturnValue(
      builder({
        data: [
          {
            id: 'p1',
            name: 'Fulano',
            notes: 'Furto',
            photo_url: null,
            created_at: '2026-01-01T00:00:00Z',
            user_id: 'admin',
          },
        ],
      })
    );
    const onBlacklist = vi.fn();
    const { result } = renderHook(() =>
      useFaceRecognitionAlerts({ ...baseOptions, onBlacklistDetected: onBlacklist })
    );

    await act(async () => {
      await result.current.loadBlacklist();
    });
    await waitFor(() => expect(result.current.blacklist).toHaveLength(1));

    let event: Awaited<ReturnType<typeof result.current.processRecognition>> | undefined;
    await act(async () => {
      event = await result.current.processRecognition(
        {} as never,
        {
          personId: 'p1',
          personName: 'Fulano',
          status: 'blacklist',
          similarity: 0.93,
          isMatch: true,
        } as never
      );
    });

    expect(event?.alertCreated).toBe(true);
    expect(onBlacklist).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalled();
  });

  it('match de blacklist sem cadastro carregado nao afirma alerta', async () => {
    fromMock.mockReturnValue(builder());
    const onBlacklist = vi.fn();
    const { result } = renderHook(() =>
      useFaceRecognitionAlerts({ ...baseOptions, onBlacklistDetected: onBlacklist })
    );

    let event: Awaited<ReturnType<typeof result.current.processRecognition>> | undefined;
    await act(async () => {
      event = await result.current.processRecognition(
        {} as never,
        {
          personId: 'fantasma',
          personName: 'Fantasma',
          status: 'blacklist',
          similarity: 0.9,
          isMatch: true,
        } as never
      );
    });

    expect(event?.alertCreated).toBe(false);
    expect(onBlacklist).not.toHaveBeenCalled();
  });

  it('estatisticas refletem os eventos processados', async () => {
    fromMock.mockReturnValue(builder());
    const { result } = renderHook(() => useFaceRecognitionAlerts(baseOptions));

    await act(async () => {
      await result.current.processRecognition(
        {} as never,
        {
          personId: 'a',
          personName: 'A',
          status: 'known',
          similarity: 0.8,
          isMatch: true,
        } as never
      );
      await result.current.processRecognition(
        {} as never,
        {
          personId: 'b',
          personName: 'B',
          status: 'unknown',
          similarity: 0.2,
          isMatch: false,
        } as never
      );
    });

    expect(result.current.stats.totalRecognitions).toBe(2);
    expect(result.current.stats.knownCount).toBe(1);
    expect(result.current.stats.unknownCount).toBe(1);
    expect(result.current.stats.averageSimilarity).toBeCloseTo(0.5, 5);
  });
});
