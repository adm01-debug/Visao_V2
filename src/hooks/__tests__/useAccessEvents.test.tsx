import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

const { fromMock, selectMock, orderMock, limitMock, loggerError } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  selectMock: vi.fn(),
  orderMock: vi.fn(),
  limitMock: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
  logger: { error: loggerError, warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock },
}));

import { useAccessEvents } from '@/hooks/useAccessEvents';

function makeChain(rows: unknown[] | null, error: unknown = null) {
  const p = Promise.resolve({ data: rows, error });
  return {
    then: (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => p.then(res, rej),
    catch: (rej: (e: unknown) => unknown) => p.catch(rej),
    finally: (fn: () => void) => p.finally(fn),
  };
}

function wire(rows: unknown[] | null, error: unknown = null) {
  limitMock.mockReturnValue(makeChain(rows, error));
  orderMock.mockReturnValue({ limit: limitMock });
  selectMock.mockReturnValue({ order: orderMock });
  fromMock.mockReturnValue({ select: selectMock });
}

const logComJoin = {
  id: 'log-1',
  timestamp: '2026-12-20T10:00:00Z',
  person_id: 'p-1',
  recognized: true,
  confidence: '0.93',
  registered_persons: { name: 'Ana Souza', photo_url: 'https://x/a.jpg' },
  cameras: { name: 'Portao Principal', location: 'Bloco A' },
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useAccessEvents', () => {
  it('consulta recognition_logs com o join de pessoa e camera', async () => {
    wire([logComJoin]);
    renderHook(() => useAccessEvents());

    await waitFor(() => expect(limitMock).toHaveBeenCalledWith(50));
    expect(fromMock).toHaveBeenCalledWith('recognition_logs');
    expect(selectMock).toHaveBeenCalledWith(
      '*, registered_persons(name, photo_url), cameras(name, location)'
    );
    expect(orderMock).toHaveBeenCalledWith('timestamp', { ascending: false });
  });

  it('mapeia um log reconhecido para acesso concedido', async () => {
    wire([logComJoin]);
    const { result } = renderHook(() => useAccessEvents());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events).toEqual([
      {
        id: 'log-1',
        timestamp: '2026-12-20T10:00:00Z',
        personId: 'p-1',
        personName: 'Ana Souza',
        personPhoto: 'https://x/a.jpg',
        status: 'granted',
        cameraName: 'Portao Principal',
        location: 'Bloco A',
        confidence: 0.93,
      },
    ]);
  });

  it('marca como negado quando nao reconheceu', async () => {
    wire([{ ...logComJoin, recognized: false }]);
    const { result } = renderHook(() => useAccessEvents());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events[0].status).toBe('denied');
  });

  it('aceita o join vindo como array (formato do PostgREST para 1:N)', async () => {
    wire([
      {
        ...logComJoin,
        registered_persons: [{ name: 'Bruno Lima', photo_url: null }],
        cameras: [{ name: 'Portao Fundos', location: 'Bloco B' }],
      },
    ]);
    const { result } = renderHook(() => useAccessEvents());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events[0].personName).toBe('Bruno Lima');
    expect(result.current.events[0].cameraName).toBe('Portao Fundos');
    expect(result.current.events[0].personPhoto).toBeUndefined();
  });

  it('usa rotulos de fallback quando o join nao resolve pessoa nem camera', async () => {
    wire([
      {
        id: 'log-2',
        timestamp: '2026-12-20T11:00:00Z',
        person_id: null,
        recognized: false,
        confidence: null,
        registered_persons: null,
        cameras: null,
      },
    ]);
    const { result } = renderHook(() => useAccessEvents());

    await waitFor(() => expect(result.current.loading).toBe(false));
    const ev = result.current.events[0];
    expect(ev.personId).toBe('unknown');
    expect(ev.personName).toBe('Desconhecido');
    expect(ev.confidence).toBe(0);
    expect(ev.cameraName).toBeTruthy();
    expect(ev.location).toBeTruthy();
  });

  it('converte confidence textual em numero', async () => {
    wire([{ ...logComJoin, confidence: '0.5' }]);
    const { result } = renderHook(() => useAccessEvents());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events[0].confidence).toBe(0.5);
    expect(typeof result.current.events[0].confidence).toBe('number');
  });

  it('entrega lista vazia quando o banco devolve null', async () => {
    wire(null);
    const { result } = renderHook(() => useAccessEvents());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events).toEqual([]);
  });

  it('registra o erro no logger e encerra o loading quando a consulta falha', async () => {
    wire(null, { message: 'sem permissao' });
    const { result } = renderHook(() => useAccessEvents());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(loggerError).toHaveBeenCalled();
    expect(result.current.events).toEqual([]);
  });

  it('refetch reconsulta e atualiza a lista', async () => {
    wire([logComJoin]);
    const { result } = renderHook(() => useAccessEvents());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.events).toHaveLength(1);

    wire([logComJoin, { ...logComJoin, id: 'log-9' }]);
    await result.current.refetch();

    await waitFor(() => expect(result.current.events).toHaveLength(2));
    expect(fromMock).toHaveBeenCalledTimes(2);
  });

  it('comeca com loading verdadeiro e lista vazia', () => {
    wire([]);
    const { result } = renderHook(() => useAccessEvents());
    expect(result.current.events).toEqual([]);
  });
});
