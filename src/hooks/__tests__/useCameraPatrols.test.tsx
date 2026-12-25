import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const {
  fromMock,
  selectMock,
  selectEqMock,
  orderMock,
  insertMock,
  insertSelectMock,
  insertSingleMock,
  deleteMock,
  deleteEqMock,
  invalidateQueries,
  insertStops,
  toastError,
  toastSuccess,
} = vi.hoisted(() => {
  const selectEqMock = vi.fn();
  const orderMock = vi.fn();
  const selectMock = vi.fn(() => ({ eq: selectEqMock }));
  const insertSingleMock = vi.fn();
  const insertSelectMock = vi.fn(() => ({ single: insertSingleMock }));
  const insertMock = vi.fn(() => ({ select: insertSelectMock }));
  const insertStopsMock = vi.fn(() => Promise.resolve({ error: null }));
  const deleteEqMock = vi.fn(() => Promise.resolve({ error: null }));
  const deleteMock = vi.fn(() => ({ eq: deleteEqMock }));
  return {
    fromMock: vi.fn((table: string) => {
      if (table === 'camera_patrols') {
        return {
          select: selectMock,
          insert: insertMock,
          delete: deleteMock,
        };
      }
      return { insert: insertStopsMock };
    }),
    selectMock,
    selectEqMock,
    orderMock,
    insertMock,
    insertSelectMock,
    insertSingleMock,
    deleteMock,
    deleteEqMock,
    insertStops: insertStopsMock,
    toastError: vi.fn(),
    toastSuccess: vi.fn(),
  };
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock },
}));

vi.mock('sonner', () => ({ toast: { error: toastError, success: toastSuccess } }));

const newClient = () => {
  const c = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  vi.spyOn(c, 'invalidateQueries').mockResolvedValue(undefined);
  return c;
};
let queryClient: QueryClient = newClient();

const wrapper = ({ children }: { children: React.ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

import { useCameraPatrols, useCreatePatrol, useDeletePatrol } from '../useCameraPatrols';

const patrolRow = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  camera_id: 'cam-1',
  name: 'Ronda noturna',
  loop_enabled: true,
  camera_patrol_stops: [
    {
      id: 's1',
      preset_id: 'pr1',
      stop_order: 0,
      dwell_seconds: 30,
      camera_presets: { preset_number: 1, name: 'Portao' },
    },
    {
      id: 's2',
      preset_id: 'pr2',
      stop_order: 1,
      dwell_seconds: 30,
      camera_presets: { preset_number: 2, name: 'Patio' },
    },
  ],
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  queryClient = newClient();
  selectEqMock.mockReturnValue({ order: orderMock });
  orderMock.mockResolvedValue({ data: [], error: null });
});

describe('useCameraPatrols', () => {
  it('nao consulta sem camera', () => {
    const { result } = renderHook(() => useCameraPatrols(null), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('consulta a tabela e o embed das paradas', async () => {
    orderMock.mockResolvedValue({ data: [], error: null });
    renderHook(() => useCameraPatrols('cam-1'), { wrapper });
    await waitFor(() => expect(orderMock).toHaveBeenCalled());
    expect(fromMock).toHaveBeenCalledWith('camera_patrols');
    const sel = selectMock.mock.calls[0][0] as string;
    expect(sel).toContain('camera_patrol_stops');
    expect(selectEqMock).toHaveBeenCalledWith('camera_id', 'cam-1');
    expect(orderMock).toHaveBeenCalledWith('created_at', { ascending: true });
  });

  it('ordena as paradas por stop_order', async () => {
    orderMock.mockResolvedValue({
      data: [
        patrolRow({
          camera_patrol_stops: [
            {
              id: 's2',
              preset_id: 'pr2',
              stop_order: 1,
              dwell_seconds: 10,
              camera_presets: { preset_number: 2, name: 'Patio' },
            },
            {
              id: 's1',
              preset_id: 'pr1',
              stop_order: 0,
              dwell_seconds: 20,
              camera_presets: { preset_number: 1, name: 'Portao' },
            },
          ],
        }),
      ],
      error: null,
    });
    const { result } = renderHook(() => useCameraPatrols('cam-1'), { wrapper });
    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(result.current.data![0].stops.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(result.current.data![0].stops[0].preset_name).toBe('Portao');
  });

  it('preset ausente vira null em vez de estourar', async () => {
    orderMock.mockResolvedValue({
      data: [
        patrolRow({
          camera_patrol_stops: [
            { id: 's1', preset_id: 'pr1', stop_order: 0, dwell_seconds: 10, camera_presets: null },
          ],
        }),
      ],
      error: null,
    });
    const { result } = renderHook(() => useCameraPatrols('cam-1'), { wrapper });
    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(result.current.data![0].stops[0].preset_number).toBeNull();
    expect(result.current.data![0].stops[0].preset_name).toBeNull();
  });

  it('lista vazia quando data e null', async () => {
    orderMock.mockResolvedValue({ data: null, error: null });
    const { result } = renderHook(() => useCameraPatrols('cam-1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });

  it('propaga erro de transporte', async () => {
    orderMock.mockResolvedValue({ data: null, error: { message: 'boom' } });
    const { result } = renderHook(() => useCameraPatrols('cam-1'), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe('boom');
  });
});

describe('useCreatePatrol', () => {
  it('rejeita patrulha com menos de 2 paradas sem tocar no banco', async () => {
    const { result } = renderHook(() => useCreatePatrol(), { wrapper });
    await expect(
      result.current.mutateAsync({
        cameraId: 'cam-1',
        userId: 'u1',
        name: 'X',
        loopEnabled: false,
        stops: [{ preset_id: 'pr1', dwell_seconds: 10 }],
      })
    ).rejects.toThrow(/2 paradas/);
    expect(fromMock).not.toHaveBeenCalled();
  });

  it('insere a patrulha e as paradas com indice sequencial', async () => {
    insertSingleMock.mockResolvedValue({ data: { id: 'novo' }, error: null });
    const { result } = renderHook(() => useCreatePatrol(), { wrapper });
    await result.current.mutateAsync({
      cameraId: 'cam-1',
      userId: 'u1',
      name: 'Ronda',
      loopEnabled: true,
      stops: [
        { preset_id: 'pr1', dwell_seconds: 15 },
        { preset_id: 'pr2', dwell_seconds: 45 },
      ],
    });
    expect(insertMock).toHaveBeenCalledWith({
      camera_id: 'cam-1',
      user_id: 'u1',
      name: 'Ronda',
      loop_enabled: true,
    });
    expect(insertStops).toHaveBeenCalledWith([
      { patrol_id: 'novo', preset_id: 'pr1', stop_order: 0, dwell_seconds: 15 },
      { patrol_id: 'novo', preset_id: 'pr2', stop_order: 1, dwell_seconds: 45 },
    ]);
    expect(toastSuccess).toHaveBeenCalledWith('Patrulha criada');
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['camera-patrols', 'cam-1'],
    });
  });

  it('falha nas paradas remove a patrulha orfa (rollback)', async () => {
    insertSingleMock.mockResolvedValue({ data: { id: 'orfao' }, error: null });
    insertStops.mockResolvedValueOnce({ error: { message: 'stops broke' } });
    deleteEqMock.mockResolvedValue({ error: null });
    const { result } = renderHook(() => useCreatePatrol(), { wrapper });
    await expect(
      result.current.mutateAsync({
        cameraId: 'cam-1',
        userId: 'u1',
        name: 'Ronda',
        loopEnabled: false,
        stops: [
          { preset_id: 'pr1', dwell_seconds: 10 },
          { preset_id: 'pr2', dwell_seconds: 10 },
        ],
      })
    ).rejects.toThrow('stops broke');
    expect(deleteMock).toHaveBeenCalled();
    expect(deleteEqMock).toHaveBeenCalledWith('id', 'orfao');
    expect(toastError).toHaveBeenCalled();
  });
});

describe('useDeletePatrol', () => {
  it('apaga por id e invalida o cache da camera', async () => {
    const { result } = renderHook(() => useDeletePatrol(), { wrapper });
    await result.current.mutateAsync({ patrolId: 'p1', cameraId: 'cam-1' });
    expect(deleteEqMock).toHaveBeenCalledWith('id', 'p1');
    expect(queryClient.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['camera-patrols', 'cam-1'],
    });
    expect(toastSuccess).toHaveBeenCalledWith('Patrulha removida');
  });

  it('erro de transporte aparece no toast', async () => {
    deleteEqMock.mockResolvedValue({ error: { message: 'sem permissao' } });
    const { result } = renderHook(() => useDeletePatrol(), { wrapper });
    await expect(result.current.mutateAsync({ patrolId: 'p1', cameraId: 'cam-1' })).rejects.toThrow(
      'sem permissao'
    );
    expect(toastError).toHaveBeenCalledWith('sem permissao');
  });
});
