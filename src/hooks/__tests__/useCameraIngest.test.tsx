import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const {
  fromMock,
  selectMock,
  eqMock,
  inMock,
  maybeSingleMock,
  upsertMock,
  upsertSelectMock,
  upsertSingleMock,
  updateMock,
  updateEqMock,
  updateSelectMock,
  updateSingleMock,
  authState,
} = vi.hoisted(() => ({
  fromMock: vi.fn(),
  selectMock: vi.fn(),
  eqMock: vi.fn(),
  inMock: vi.fn(),
  maybeSingleMock: vi.fn(),
  upsertMock: vi.fn(),
  upsertSelectMock: vi.fn(),
  upsertSingleMock: vi.fn(),
  updateMock: vi.fn(),
  updateEqMock: vi.fn(),
  updateSelectMock: vi.fn(),
  updateSingleMock: vi.fn(),
  authState: { user: { id: 'user-1' } as { id: string } | null },
}));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: authState.user }) }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: fromMock },
}));

import { useCameraIngest } from '@/hooks/useCameraIngest';

const endpoint = {
  id: 'ep-1',
  camera_id: 'cam-1',
  user_id: 'user-1',
  protocol: 'rtmp_push',
  stream_key: 'a'.repeat(64),
  status: 'pending',
};

beforeEach(() => {
  vi.clearAllMocks();
  authState.user = { id: 'user-1' };
  maybeSingleMock.mockResolvedValue({ data: null, error: null });
  inMock.mockReturnValue({ maybeSingle: maybeSingleMock });
  eqMock.mockReturnValue({ in: inMock });
  selectMock.mockReturnValue({ eq: eqMock });
  upsertSingleMock.mockResolvedValue({ data: endpoint, error: null });
  upsertSelectMock.mockReturnValue({ single: upsertSingleMock });
  upsertMock.mockReturnValue({ select: upsertSelectMock });
  updateSingleMock.mockResolvedValue({ data: endpoint, error: null });
  updateSelectMock.mockReturnValue({ single: updateSingleMock });
  updateEqMock.mockReturnValue({ select: updateSelectMock });
  updateMock.mockReturnValue({ eq: updateEqMock });
  fromMock.mockReturnValue({
    select: selectMock,
    upsert: upsertMock,
    update: updateMock,
  });
});

describe('useCameraIngest', () => {
  it('nao consulta nada quando nao ha camera selecionada', async () => {
    const { result } = renderHook(() => useCameraIngest(null));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fromMock).not.toHaveBeenCalled();
    expect(result.current.endpoint).toBeNull();
  });

  it('busca o endpoint push da camera filtrando pelos protocolos de push', async () => {
    renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(maybeSingleMock).toHaveBeenCalled());
    expect(fromMock).toHaveBeenCalledWith('camera_ingest_endpoints');
    expect(eqMock).toHaveBeenCalledWith('camera_id', 'cam-1');
    expect(inMock).toHaveBeenCalledWith('protocol', ['rtmp_push', 'srt_push']);
  });

  it('carrega o endpoint existente', async () => {
    maybeSingleMock.mockResolvedValue({ data: endpoint, error: null });
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.endpoint).toEqual(endpoint));
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('expõe erro de leitura sem quebrar a tela', async () => {
    maybeSingleMock.mockResolvedValue({ data: null, error: { message: 'sem permissao' } });
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('sem permissao');
    expect(result.current.endpoint).toBeNull();
  });

  it('enablePush grava camera, usuario, protocolo e status pending', async () => {
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.enablePush('rtmp_push');
    });

    expect(upsertMock).toHaveBeenCalledTimes(1);
    const [payload, options] = upsertMock.mock.calls[0];
    expect(payload).toMatchObject({
      camera_id: 'cam-1',
      user_id: 'user-1',
      protocol: 'rtmp_push',
      status: 'pending',
    });
    expect(options).toEqual({ onConflict: 'camera_id,protocol' });
    expect(result.current.endpoint).toEqual(endpoint);
  });

  it('a chave gerada tem 64 caracteres hexadecimais (exigencia do banco)', async () => {
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.enablePush('srt_push');
    });

    const payload = upsertMock.mock.calls[0][0];
    expect(payload.stream_key).toMatch(/^[0-9a-f]{64}$/);
  });

  it('duas chaves geradas nunca sao iguais', async () => {
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.enablePush('rtmp_push');
    });
    await act(async () => {
      await result.current.enablePush('srt_push');
    });

    const primeira = upsertMock.mock.calls[0][0].stream_key;
    const segunda = upsertMock.mock.calls[1][0].stream_key;
    expect(primeira).not.toBe(segunda);
  });

  it('enablePush sem usuario nao escreve nada', async () => {
    authState.user = null;
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.enablePush('rtmp_push');
    });

    expect(upsertMock).not.toHaveBeenCalled();
  });

  it('rotateKey troca a chave do endpoint atual', async () => {
    maybeSingleMock.mockResolvedValue({ data: endpoint, error: null });
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.endpoint).toEqual(endpoint));

    await act(async () => {
      await result.current.rotateKey();
    });

    expect(updateMock).toHaveBeenCalledTimes(1);
    const payload = updateMock.mock.calls[0][0];
    expect(payload.stream_key).toMatch(/^[0-9a-f]{64}$/);
    expect(payload.stream_key).not.toBe(endpoint.stream_key);
    expect(updateEqMock).toHaveBeenCalledWith('id', 'ep-1');
  });

  it('rotateKey sem endpoint nao escreve nada', async () => {
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.rotateKey();
    });

    expect(updateMock).not.toHaveBeenCalled();
  });

  it('revoke marca o endpoint como revoked sem trocar a chave', async () => {
    maybeSingleMock.mockResolvedValue({ data: endpoint, error: null });
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.endpoint).toEqual(endpoint));

    await act(async () => {
      await result.current.revoke();
    });

    const payload = updateMock.mock.calls[0][0];
    expect(payload).toEqual({ status: 'revoked' });
    expect(updateEqMock).toHaveBeenCalledWith('id', 'ep-1');
  });

  it('revoke sem endpoint nao escreve nada', async () => {
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.revoke();
    });

    expect(updateMock).not.toHaveBeenCalled();
  });

  it('erro ao habilitar push fica em error e nao troca o endpoint', async () => {
    upsertSingleMock.mockResolvedValue({ data: null, error: { message: 'conflito' } });
    const { result } = renderHook(() => useCameraIngest('cam-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.enablePush('rtmp_push');
    });

    expect(result.current.error).toBe('conflito');
    expect(result.current.endpoint).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('reload reconsulta quando a camera muda', async () => {
    const { rerender } = renderHook(({ id }) => useCameraIngest(id), {
      initialProps: { id: 'cam-1' as string | null },
    });
    await waitFor(() => expect(maybeSingleMock).toHaveBeenCalledTimes(1));

    rerender({ id: 'cam-2' });
    await waitFor(() => expect(maybeSingleMock).toHaveBeenCalledTimes(2));
    expect(eqMock).toHaveBeenLastCalledWith('camera_id', 'cam-2');
  });
});
