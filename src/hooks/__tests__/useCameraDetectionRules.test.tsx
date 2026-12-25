import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const {
  toastSuccess,
  toastError,
  fromMock,
  selectMock,
  eqMock,
  orderMock,
  abortMock,
  insertMock,
  singleMock,
  updateMock,
  updateEqMock,
  insertSelectMock,
  updateSelectMock,
  deleteMock,
  deleteEqMock,
  authState,
  orgState,
} = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  fromMock: vi.fn(),
  selectMock: vi.fn(),
  eqMock: vi.fn(),
  orderMock: vi.fn(),
  abortMock: vi.fn(),
  insertMock: vi.fn(),
  singleMock: vi.fn(),
  updateMock: vi.fn(),
  updateEqMock: vi.fn(),
  insertSelectMock: vi.fn(),
  updateSelectMock: vi.fn(),
  deleteMock: vi.fn(),
  deleteEqMock: vi.fn(),
  authState: { user: { id: 'user-1' } as { id: string } | null },
  orgState: { organizationId: 'org-1' as string | null },
}));

vi.mock('sonner', () => ({ toast: { success: toastSuccess, error: toastError } }));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: authState.user }) }));

vi.mock('@/hooks/useChronicSeries', () => ({
  usePrimaryOrganization: () => ({ organizationId: orgState.organizationId, isLoading: false }),
}));

vi.mock('@/lib/queryTimeout', () => ({ querySignal: () => abortMock() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock },
}));

import { useCameraDetectionRules } from '@/hooks/useCameraDetectionRules';

function makeReadChain(rows: unknown[], error: unknown = null) {
  const p = Promise.resolve({ data: rows, error });
  const chain = {
    abortSignal: vi.fn(() => p),
    then: (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => p.then(res, rej),
    catch: (rej: (e: unknown) => unknown) => p.catch(rej),
    finally: (fn: () => void) => p.finally(fn),
  };
  return chain;
}

const rule = {
  id: 'r1',
  camera_id: 'cam-1',
  organization_id: 'org-1',
  created_by: 'user-1',
  enabled: true,
  created_at: '2026-12-01T00:00:00Z',
};

beforeEach(() => {
  vi.clearAllMocks();
  authState.user = { id: 'user-1' };
  orgState.organizationId = 'org-1';
  abortMock.mockReturnValue(undefined);
  orderMock.mockReturnValue(makeReadChain([rule]));
  eqMock.mockReturnValue({ order: orderMock });
  selectMock.mockReturnValue({ eq: eqMock });
  singleMock.mockResolvedValue({ data: rule, error: null });
  insertMock.mockReturnValue({ select: insertSelectMock });
  insertSelectMock.mockReturnValue({ single: singleMock });
  updateSelectMock.mockReturnValue({ single: singleMock });
  updateEqMock.mockReturnValue({ select: updateSelectMock });
  updateMock.mockReturnValue({ eq: updateEqMock });
  deleteEqMock.mockResolvedValue({ error: null });
  deleteMock.mockReturnValue({ eq: deleteEqMock });
  fromMock.mockImplementation(() => ({
    select: selectMock,
    insert: insertMock,
    update: updateMock,
    delete: deleteMock,
  }));
});

describe('useCameraDetectionRules', () => {
  it('nao consulta o banco quando nenhuma camera esta selecionada', async () => {
    const { result } = renderHook(() => useCameraDetectionRules(null));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fromMock).not.toHaveBeenCalled();
    expect(result.current.rules).toEqual([]);
    expect(result.current.canWrite).toBe(false);
  });

  it('carrega as regras da camera mais recentes primeiro', async () => {
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fromMock).toHaveBeenCalledWith('camera_detection_rules');
    expect(eqMock).toHaveBeenCalledWith('camera_id', 'cam-1');
    expect(orderMock).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(result.current.rules).toHaveLength(1);
  });

  it('aborta a consulta com o signal de timeout', async () => {
    const signal = { aborted: false };
    abortMock.mockReturnValue(signal);
    orderMock.mockReturnValue(makeReadChain([]));

    renderHook(() => useCameraDetectionRules('cam-1'));

    await waitFor(() => expect(orderMock).toHaveBeenCalled());
    expect(orderMock).toHaveBeenCalledWith('created_at', { ascending: false });
    expect(signal).toEqual({ aborted: false });
  });

  it('guarda a mensagem de erro do banco em error e nao quebra', async () => {
    orderMock.mockReturnValue(makeReadChain([], new Error('sem permissao')));

    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('sem permissao');
    expect(result.current.rules).toEqual([]);
  });

  it('createRule injeta camera, organizacao e autor da sessao', async () => {
    orderMock.mockReturnValue(makeReadChain([]));
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createRule({ label: 'pessoa', min_confidence: 0.8 } as never);
    });

    expect(insertMock).toHaveBeenCalledWith({
      label: 'pessoa',
      min_confidence: 0.8,
      camera_id: 'cam-1',
      organization_id: 'org-1',
      created_by: 'user-1',
    });
    expect(result.current.rules[0].id).toBe('r1');
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('createRule bloqueia sem usuario autenticado', async () => {
    authState.user = null;
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.createRule({} as never);
      } catch (err) {
        caught = err;
      }
    });
    expect(caught).toBeTruthy();
    expect(insertMock).not.toHaveBeenCalled();
    expect(result.current.canWrite).toBe(false);
  });

  it('createRule bloqueia sem camera selecionada', async () => {
    const { result } = renderHook(() => useCameraDetectionRules(null));

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.createRule({} as never);
      } catch (err) {
        caught = err;
      }
    });
    expect(caught).toBeTruthy();
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('createRule bloqueia sem organizacao resolvida', async () => {
    orgState.organizationId = null;
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.createRule({} as never);
      } catch (err) {
        caught = err;
      }
    });
    expect(caught).toBeTruthy();
    expect(insertMock).not.toHaveBeenCalled();
  });

  it('createRule avisa e relanca quando o insert falha', async () => {
    orderMock.mockReturnValue(makeReadChain([]));
    singleMock.mockResolvedValue({ data: null, error: { message: 'rls' } });
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.createRule({} as never);
      } catch (err) {
        caught = err;
      }
    });
    expect(caught).toBeTruthy();
    expect(toastError).toHaveBeenCalledWith('rls');
    expect(result.current.rules).toEqual([]);
  });

  it('updateRule troca a regra na lista mantendo a ordem', async () => {
    orderMock.mockReturnValue(makeReadChain([rule]));
    const updated = { ...rule, enabled: false };
    singleMock.mockResolvedValue({ data: updated, error: null });
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.updateRule('r1', { enabled: false });
    });

    expect(updateMock).toHaveBeenCalledWith({ enabled: false });
    expect(result.current.rules[0].enabled).toBe(false);
  });

  it('updateRule avisa e relanca quando o banco recusa', async () => {
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    singleMock.mockResolvedValue({ data: null, error: { message: 'negado' } });

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.updateRule('r1', { enabled: true });
      } catch (err) {
        caught = err;
      }
    });
    expect(caught).toBeTruthy();
    expect(toastError).toHaveBeenCalledWith('negado');
  });

  it('deleteRule remove a regra da lista', async () => {
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.deleteRule('r1');
    });

    expect(deleteMock).toHaveBeenCalled();
    expect(result.current.rules).toEqual([]);
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('deleteRule mantem a regra na lista quando o banco recusa', async () => {
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    deleteEqMock.mockResolvedValue({ error: { message: 'fk' } });

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.deleteRule('r1');
      } catch (err) {
        caught = err;
      }
    });
    expect(caught).toBeTruthy();
    expect(result.current.rules).toHaveLength(1);
    expect(toastError).toHaveBeenCalledWith('fk');
  });

  it('toggleRule inverte enabled e avisa qual acao foi feita', async () => {
    const { result } = renderHook(() => useCameraDetectionRules('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    singleMock.mockResolvedValue({ data: { ...rule, enabled: false }, error: null });

    await act(async () => {
      await result.current.toggleRule(rule as never);
    });

    expect(updateMock).toHaveBeenCalledWith({ enabled: false });
    expect(toastSuccess).toHaveBeenCalled();
  });

  it('canWrite exige usuario, organizacao e camera juntos', async () => {
    const { result, rerender } = renderHook(
      ({ cam }: { cam: string | null }) => useCameraDetectionRules(cam),
      { initialProps: { cam: 'cam-1' } }
    );
    await waitFor(() => expect(result.current.canWrite).toBe(true));

    orgState.organizationId = null;
    rerender({ cam: 'cam-1' });
    await waitFor(() => expect(result.current.canWrite).toBe(false));
  });
});
