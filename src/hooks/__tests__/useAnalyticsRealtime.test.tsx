import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const { channelMock, removeChannelMock, canais } = vi.hoisted(() => {
  const canais: Array<{
    name: string;
    handlers: Array<{ event: string; filter: { table?: string }; cb: () => void }>;
    statusCb?: (status: string) => void;
    on: ReturnType<typeof vi.fn>;
    subscribe: ReturnType<typeof vi.fn>;
  }> = [];
  const channelMock = vi.fn((name: string) => {
    const canal = {
      name,
      handlers: [] as Array<{ event: string; filter: { table?: string }; cb: () => void }>,
      statusCb: undefined as ((status: string) => void) | undefined,
      on: vi.fn(),
      subscribe: vi.fn(),
    };
    canal.on.mockImplementation((event: string, filter: { table?: string }, cb: () => void) => {
      canal.handlers.push({ event, filter, cb });
      return canal;
    });
    canal.subscribe.mockImplementation((cb: (status: string) => void) => {
      canal.statusCb = cb;
      return canal;
    });
    canais.push(canal);
    return canal;
  });
  const removeChannelMock = vi.fn();
  return { channelMock, removeChannelMock, canais };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { channel: channelMock, removeChannel: removeChannelMock },
}));

import { useAnalyticsRealtime } from '@/hooks/useAnalyticsRealtime';

function dispararTabela(table: string) {
  const canal = canais[canais.length - 1];
  const h = canal.handlers.find((x) => x.filter.table === table);
  expect(h).toBeTruthy();
  h!.cb();
}

beforeEach(() => {
  vi.clearAllMocks();
  canais.length = 0;
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useAnalyticsRealtime', () => {
  it('comeca desconectado e sem data de atualizacao', () => {
    const { result } = renderHook(() => useAnalyticsRealtime(vi.fn()));
    expect(result.current.desconectado).toBe(true);
    expect(result.current.atualizadoEm).toBeNull();
  });

  it('assina as tres tabelas que alimentam o Analytics', () => {
    renderHook(() => useAnalyticsRealtime(vi.fn()));
    const canal = canais[0];
    const tabelas = canal.handlers.map((h) => h.filter.table);
    expect(tabelas).toEqual(['alerts', 'analysis_history', 'plate_detections']);
    canal.handlers.forEach((h) => expect(h.event).toBe('postgres_changes'));
    expect(canal.subscribe).toHaveBeenCalled();
  });

  it('usa nome de canal unico por montagem (nao quebra no StrictMode)', () => {
    renderHook(() => useAnalyticsRealtime(vi.fn()));
    renderHook(() => useAnalyticsRealtime(vi.fn()));
    expect(canais).toHaveLength(2);
    expect(canais[0].name).not.toBe(canais[1].name);
    expect(canais[0].name).toContain('analytics-realtime-');
  });

  it('marca como conectado quando o status e SUBSCRIBED', () => {
    const { result } = renderHook(() => useAnalyticsRealtime(vi.fn()));
    act(() => {
      canais[0].statusCb!('SUBSCRIBED');
    });
    expect(result.current.desconectado).toBe(false);
  });

  it('marca como desconectado quando o canal cai', () => {
    const { result } = renderHook(() => useAnalyticsRealtime(vi.fn()));
    act(() => {
      canais[0].statusCb!('SUBSCRIBED');
    });
    expect(result.current.desconectado).toBe(false);
    act(() => {
      canais[0].statusCb!('CHANNEL_ERROR');
    });
    expect(result.current.desconectado).toBe(true);
  });

  it('agrupa uma rajada de eventos num unico onChange', () => {
    const onChange = vi.fn();
    renderHook(() => useAnalyticsRealtime(onChange, { debounceMs: 1000 }));

    act(() => {
      dispararTabela('alerts');
      dispararTabela('alerts');
      dispararTabela('analysis_history');
      dispararTabela('plate_detections');
    });

    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('atualiza atualizadoEm depois do debounce', async () => {
    const onChange = vi.fn();
    const { result } = renderHook(() => useAnalyticsRealtime(onChange, { debounceMs: 500 }));

    act(() => {
      dispararTabela('alerts');
    });
    expect(result.current.atualizadoEm).toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current.atualizadoEm).toBeInstanceOf(Date);
  });

  it('dispara de novo em outra rajada, passado o debounce', () => {
    const onChange = vi.fn();
    renderHook(() => useAnalyticsRealtime(onChange, { debounceMs: 300 }));

    act(() => {
      dispararTabela('alerts');
      vi.advanceTimersByTime(300);
    });
    expect(onChange).toHaveBeenCalledTimes(1);

    act(() => {
      dispararTabela('alerts');
      vi.advanceTimersByTime(300);
    });
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('nao dispara onChange se desmontar antes do debounce', () => {
    const onChange = vi.fn();
    const { unmount } = renderHook(() => useAnalyticsRealtime(onChange, { debounceMs: 1000 }));

    act(() => {
      dispararTabela('alerts');
    });
    unmount();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('remove o canal ao desmontar', () => {
    const { unmount } = renderHook(() => useAnalyticsRealtime(vi.fn()));
    const canal = canais[0];
    unmount();
    expect(removeChannelMock).toHaveBeenCalledWith(canal);
  });

  it('usa o onChange mais recente sem recriar o canal', () => {
    const primeiro = vi.fn();
    const segundo = vi.fn();
    const { rerender } = renderHook(({ cb }) => useAnalyticsRealtime(cb, { debounceMs: 100 }), {
      initialProps: { cb: primeiro },
    });
    const canalOriginal = canais[0];

    rerender({ cb: segundo });
    expect(channelMock).toHaveBeenCalledTimes(1);

    act(() => {
      dispararTabela('alerts');
      vi.advanceTimersByTime(100);
    });

    expect(primeiro).not.toHaveBeenCalled();
    expect(segundo).toHaveBeenCalledTimes(1);
    expect(canais[0]).toBe(canalOriginal);
  });
});
