import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const {
  fromMock,
  selectMock,
  orderMock,
  insertMock,
  insertSelectMock,
  insertSingleMock,
  updateMock,
  updateEqMock,
  deleteMock,
  deleteEqMock,
  channelMock,
  removeChannelMock,
  canais,
  toastError,
  toastSuccess,
  authState,
} = vi.hoisted(() => {
  const canais: Array<{ name: string; handlers: unknown[]; on: ReturnType<typeof vi.fn> }> = [];
  const channelMock = vi.fn((name: string) => {
    const canal = { name, handlers: [] as unknown[], on: vi.fn(), subscribe: vi.fn() };
    canal.on.mockImplementation(() => canal);
    canal.subscribe.mockImplementation(() => canal);
    canais.push(canal);
    return canal;
  });
  return {
    fromMock: vi.fn(),
    selectMock: vi.fn(),
    orderMock: vi.fn(),
    insertMock: vi.fn(),
    insertSelectMock: vi.fn(),
    insertSingleMock: vi.fn(),
    updateMock: vi.fn(),
    updateEqMock: vi.fn(),
    deleteMock: vi.fn(),
    deleteEqMock: vi.fn(),
    channelMock,
    removeChannelMock: vi.fn(),
    canais,
    toastError: vi.fn(),
    toastSuccess: vi.fn(),
    authState: { user: { id: 'user-1' } as { id: string } | null },
  };
});

vi.mock('sonner', () => ({ toast: { error: toastError, success: toastSuccess } }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: authState.user }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock, channel: channelMock, removeChannel: removeChannelMock },
}));

import {
  useCameraSchedules,
  validateScheduleInput,
  daysToCronField,
  buildDailyCron,
  type ScheduleInput,
} from '@/hooks/useCameraSchedules';

const agendamento = {
  id: 's-1',
  user_id: 'user-1',
  name: 'Armar a noite',
  scope: 'camera',
  camera_id: 'cam-1',
  group_id: null,
  action: 'arm',
  cron_expression: '0 22 * * *',
  timezone: 'America/Sao_Paulo',
  enabled: true,
  last_run_at: null,
  last_status: null,
  last_error: null,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

const inputValido: ScheduleInput = {
  name: '  Armar a noite  ',
  scope: 'camera',
  camera_id: 'cam-1',
  action: 'arm',
  cron_expression: '  0 22 * * *  ',
};

beforeEach(() => {
  vi.clearAllMocks();
  canais.length = 0;
  authState.user = { id: 'user-1' };
  orderMock.mockResolvedValue({ data: [agendamento], error: null });
  selectMock.mockReturnValue({ order: orderMock });
  insertSingleMock.mockResolvedValue({ data: agendamento, error: null });
  insertSelectMock.mockReturnValue({ single: insertSingleMock });
  insertMock.mockReturnValue({ select: insertSelectMock });
  updateEqMock.mockResolvedValue({ error: null });
  updateMock.mockReturnValue({ eq: updateEqMock });
  deleteEqMock.mockResolvedValue({ error: null });
  deleteMock.mockReturnValue({ eq: deleteEqMock });
  fromMock.mockReturnValue({
    select: selectMock,
    insert: insertMock,
    update: updateMock,
    delete: deleteMock,
  });
});

describe('validateScheduleInput', () => {
  it('aceita um agendamento por camera completo', () => {
    expect(validateScheduleInput(inputValido)).toBeNull();
  });

  it('exige nome', () => {
    expect(validateScheduleInput({ ...inputValido, name: '   ' })).toContain('Nome');
  });

  it('exige 5 campos no cron', () => {
    expect(validateScheduleInput({ ...inputValido, cron_expression: '0 22 * *' })).toContain(
      'CRON'
    );
    expect(validateScheduleInput({ ...inputValido, cron_expression: '0 22 * * * *' })).toContain(
      'CRON'
    );
  });

  it('escopo camera exige camera', () => {
    expect(validateScheduleInput({ ...inputValido, camera_id: null })).toContain('c');
  });

  it('escopo group exige grupo', () => {
    const r = validateScheduleInput({
      ...inputValido,
      scope: 'group',
      camera_id: null,
      group_id: null,
    });
    expect(r).toBeTruthy();
  });

  it('escopo all recusa camera ou grupo marcados', () => {
    const r = validateScheduleInput({ ...inputValido, scope: 'all', camera_id: 'cam-1' });
    expect(r).toBeTruthy();
  });

  it('escopo all sem camera nem grupo e valido', () => {
    expect(
      validateScheduleInput({ ...inputValido, scope: 'all', camera_id: null, group_id: null })
    ).toBeNull();
  });
});

describe('daysToCronField', () => {
  it('nenhum dia marcado vira *', () => {
    expect(daysToCronField(0)).toBe('*');
  });

  it('todos os dias marcados vira *', () => {
    expect(daysToCronField(0b1111111)).toBe('*');
  });

  it('mapeia bit0 para domingo e bit6 para sabado', () => {
    expect(daysToCronField(0b0000001)).toBe('0');
    expect(daysToCronField(0b1000000)).toBe('6');
  });

  it('dias uteis viram lista', () => {
    expect(daysToCronField(0b0111110)).toBe('1,2,3,4,5');
  });
});

describe('buildDailyCron', () => {
  it('monta o cron de 5 campos', () => {
    expect(buildDailyCron(22, 30, 0b0111110)).toBe('30 22 * * 1,2,3,4,5');
  });

  it('limita hora e minuto ao intervalo valido', () => {
    expect(buildDailyCron(99, 99, 0)).toBe('59 23 * * *');
    expect(buildDailyCron(-5, -5, 0)).toBe('0 0 * * *');
  });

  it('arredonda valores fracionarios', () => {
    expect(buildDailyCron(22.9, 30.4, 0)).toBe('30 22 * * *');
  });

  it('o cron gerado passa na propria validacao', () => {
    const cron = buildDailyCron(8, 0, 0b0000001);
    expect(validateScheduleInput({ ...inputValido, cron_expression: cron })).toBeNull();
  });
});

describe('useCameraSchedules', () => {
  it('carrega os agendamentos do usuario', async () => {
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fromMock).toHaveBeenCalledWith('camera_schedules');
    expect(orderMock).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(result.current.schedules).toEqual([agendamento]);
  });

  it('sem usuario nao consulta o banco', async () => {
    authState.user = null;
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fromMock).not.toHaveBeenCalled();
    expect(result.current.schedules).toEqual([]);
  });

  it('erro na carga vira toast e lista vazia', async () => {
    orderMock.mockResolvedValue({ data: null, error: { message: 'sem permissao' } });
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(toastError).toHaveBeenCalledWith('sem permissao');
    expect(result.current.schedules).toEqual([]);
  });

  it('assina realtime por usuario e remove o canal ao desmontar', async () => {
    const { unmount } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(canais.length).toBeGreaterThan(0));
    expect(canais[0].name).toContain('camera-schedules-user-1');
    const canal = canais[0];
    unmount();
    expect(removeChannelMock).toHaveBeenCalledWith(canal);
  });

  it('sem usuario nao abre canal realtime', async () => {
    authState.user = null;
    renderHook(() => useCameraSchedules());
    await waitFor(() => expect(channelMock).not.toHaveBeenCalled());
  });

  it('create normaliza nome e cron e grava apenas o alvo do escopo', async () => {
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.create(inputValido);
    });

    const payload = insertMock.mock.calls[0][0];
    expect(payload).toMatchObject({
      user_id: 'user-1',
      name: 'Armar a noite',
      scope: 'camera',
      camera_id: 'cam-1',
      group_id: null,
      cron_expression: '0 22 * * *',
      timezone: 'America/Sao_Paulo',
      enabled: true,
    });
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('create com escopo group limpa camera', async () => {
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.create({
        ...inputValido,
        scope: 'group',
        camera_id: 'cam-1',
        group_id: 'g-1',
      });
    });

    const payload = insertMock.mock.calls[0][0];
    expect(payload.group_id).toBe('g-1');
    expect(payload.camera_id).toBeNull();
  });

  it('create respeita timezone e enabled informados', async () => {
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.create({ ...inputValido, timezone: 'UTC', enabled: false });
    });

    const payload = insertMock.mock.calls[0][0];
    expect(payload.timezone).toBe('UTC');
    expect(payload.enabled).toBe(false);
  });

  it('create com entrada invalida nao escreve no banco', async () => {
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.create({ ...inputValido, cron_expression: 'invalido' });
    });

    expect(insertMock).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalled();
  });

  it('create sem usuario nao escreve no banco', async () => {
    authState.user = null;
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      const r = await result.current.create(inputValido);
      expect(r).toBeNull();
    });

    expect(insertMock).not.toHaveBeenCalled();
  });

  it('create com erro do banco retorna null e avisa', async () => {
    insertSingleMock.mockResolvedValue({ data: null, error: { message: 'duplicado' } });
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    let retorno: unknown = 'x';
    await act(async () => {
      retorno = await result.current.create(inputValido);
    });

    expect(retorno).toBeNull();
    expect(toastError).toHaveBeenCalledWith('duplicado');
  });

  it('toggle grava enabled pelo id', async () => {
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.toggle('s-1', false);
    });

    expect(updateMock).toHaveBeenCalledWith({ enabled: false });
    expect(updateEqMock).toHaveBeenCalledWith('id', 's-1');
  });

  it('update aplica o patch pelo id', async () => {
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.update('s-1', { name: 'Novo nome' });
    });

    expect(updateMock).toHaveBeenCalledWith({ name: 'Novo nome' });
    expect(updateEqMock).toHaveBeenCalledWith('id', 's-1');
  });

  it('remove apaga pelo id e confirma', async () => {
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.remove('s-1');
    });

    expect(deleteMock).toHaveBeenCalled();
    expect(deleteEqMock).toHaveBeenCalledWith('id', 's-1');
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('remove com erro nao mostra sucesso', async () => {
    deleteEqMock.mockResolvedValue({ error: { message: 'fk' } });
    const { result } = renderHook(() => useCameraSchedules());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.remove('s-1');
    });

    expect(toastError).toHaveBeenCalledWith('fk');
    expect(toastSuccess).not.toHaveBeenCalled();
  });
});
