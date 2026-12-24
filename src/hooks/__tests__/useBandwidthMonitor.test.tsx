import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';

const { toastError, rpcMock, fromMock, selectMock, orderMock, limitMock, insertMock, authState } =
  vi.hoisted(() => ({
    toastError: vi.fn(),
    rpcMock: vi.fn(),
    fromMock: vi.fn(),
    selectMock: vi.fn(),
    orderMock: vi.fn(),
    limitMock: vi.fn(),
    insertMock: vi.fn(),
    authState: { user: { id: 'user-1' } as { id: string } | null },
  }));

vi.mock('sonner', () => ({ toast: { error: toastError, success: vi.fn() } }));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: authState.user }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: rpcMock, from: fromMock },
}));

import { useBandwidthMonitor } from '@/hooks/useBandwidthMonitor';

const sample = {
  id: 's1',
  camera_id: 'cam-1',
  sampled_at: '2026-12-24T10:00:00Z',
  bytes_received: 1024,
  bitrate_kbps: 8,
  fps: 30,
  resolution: '1080p',
  stream_type: 'main',
};

function okChain(rows: unknown[]) {
  const chain = {
    order: orderMock,
    limit: limitMock,
  };
  orderMock.mockReturnValue(chain);
  limitMock.mockReturnValue(Promise.resolve({ data: rows, error: null }));
  return chain;
}

beforeEach(() => {
  vi.clearAllMocks();
  authState.user = { id: 'user-1' };
  rpcMock.mockResolvedValue({ data: [], error: null });
  selectMock.mockReturnValue({ order: orderMock });
  fromMock.mockImplementation(() => ({ select: selectMock, insert: insertMock }));
  okChain([]);
  insertMock.mockResolvedValue({ error: null });
});

describe('useBandwidthMonitor', () => {
  it('nao consulta o banco sem usuario logado', async () => {
    authState.user = null;
    renderHook(() => useBandwidthMonitor());

    await waitFor(() => expect(fromMock).not.toHaveBeenCalled());
    expect(rpcMock).not.toHaveBeenCalled();
  });

  it('consulta o resumo com a janela de dias pedida', async () => {
    renderHook(() => useBandwidthMonitor(30));

    await waitFor(() => expect(rpcMock).toHaveBeenCalled());
    expect(rpcMock).toHaveBeenCalledWith('get_bandwidth_summary', { days: 30 });
  });

  it('usa 7 dias como janela padrao', async () => {
    renderHook(() => useBandwidthMonitor());

    await waitFor(() => expect(rpcMock).toHaveBeenCalled());
    expect(rpcMock).toHaveBeenCalledWith('get_bandwidth_summary', { days: 7 });
  });

  it('carrega as 200 amostras mais recentes por sampled_at desc', async () => {
    renderHook(() => useBandwidthMonitor());

    await waitFor(() => expect(limitMock).toHaveBeenCalled());
    expect(selectMock).toHaveBeenCalledWith(
      'id,camera_id,sampled_at,bytes_received,bitrate_kbps,fps,resolution,stream_type'
    );
    expect(orderMock).toHaveBeenCalledWith('sampled_at', { ascending: false });
    expect(limitMock).toHaveBeenCalledWith(200);
  });

  it('preenche resumo e amostras quando o banco responde', async () => {
    rpcMock.mockResolvedValue({
      data: [
        {
          camera_id: 'cam-1',
          camera_name: 'Portao',
          total_gb: 1.5,
          avg_bitrate_kbps: 800,
          peak_bitrate_kbps: 2000,
          sample_count: 10,
        },
      ],
      error: null,
    });
    okChain([sample]);

    const { result } = renderHook(() => useBandwidthMonitor());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.summary).toHaveLength(1);
    expect(result.current.summary[0].camera_name).toBe('Portao');
    expect(result.current.recent).toHaveLength(1);
    expect(result.current.recent[0].id).toBe('s1');
  });

  it('trata resposta nula do banco como lista vazia', async () => {
    rpcMock.mockResolvedValue({ data: null, error: null });
    okChain(null as unknown as unknown[]);
    limitMock.mockReturnValue(Promise.resolve({ data: null, error: null }));

    const { result } = renderHook(() => useBandwidthMonitor());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.summary).toEqual([]);
    expect(result.current.recent).toEqual([]);
  });

  it('avisa na tela quando a RPC do resumo falha', async () => {
    rpcMock.mockResolvedValue({ data: null, error: { message: 'sem permissao' } });
    limitMock.mockReturnValue(
      Promise.resolve({ data: null, error: { message: 'rls na amostra' } })
    );

    renderHook(() => useBandwidthMonitor());

    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(toastError).toHaveBeenCalledWith('rls na amostra');
  });

  it('avisa com mensagem padrao quando o erro nao e Error', async () => {
    rpcMock.mockRejectedValue('string solta');

    renderHook(() => useBandwidthMonitor());

    await waitFor(() => expect(toastError).toHaveBeenCalled());
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining('banda'));
  });

  it('recordSample grava o usuario da sessao e os padroes da amostra', async () => {
    const { result } = renderHook(() => useBandwidthMonitor());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.recordSample({
        camera_id: 'cam-1',
        bytes_received: 2048,
        bitrate_kbps: 1500,
      });
    });

    expect(insertMock).toHaveBeenCalledWith({
      camera_id: 'cam-1',
      user_id: 'user-1',
      bytes_received: 2048,
      bitrate_kbps: 1500,
      window_seconds: 60,
      fps: null,
      resolution: null,
      stream_type: 'main',
    });
  });

  it('recordSample preserva os campos opcionais quando informados', async () => {
    const { result } = renderHook(() => useBandwidthMonitor());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.recordSample({
        camera_id: 'cam-2',
        bytes_received: 1,
        bitrate_kbps: 2,
        window_seconds: 30,
        fps: 15,
        resolution: '720p',
        stream_type: 'hls',
      });
    });

    const payload = insertMock.mock.calls[0][0];
    expect(payload.window_seconds).toBe(30);
    expect(payload.fps).toBe(15);
    expect(payload.resolution).toBe('720p');
    expect(payload.stream_type).toBe('hls');
  });

  it('recordSample devolve false e avisa quando o insert falha', async () => {
    insertMock.mockResolvedValue({ error: { message: 'rls' } });
    const { result } = renderHook(() => useBandwidthMonitor());
    await waitFor(() => expect(result.current.loading).toBe(false));

    let ok: boolean | undefined;
    await act(async () => {
      ok = await result.current.recordSample({
        camera_id: 'cam-1',
        bytes_received: 1,
        bitrate_kbps: 1,
      });
    });

    expect(ok).toBe(false);
    expect(toastError).toHaveBeenCalledWith(expect.stringContaining('rls'));
  });

  it('recordSample nao grava sem usuario logado', async () => {
    const { result } = renderHook(() => useBandwidthMonitor());
    await waitFor(() => expect(result.current.loading).toBe(false));
    authState.user = null;
    insertMock.mockClear();

    await act(async () => {
      await result.current.recordSample({
        camera_id: 'cam-1',
        bytes_received: 1,
        bitrate_kbps: 1,
      });
    });

    expect(insertMock).not.toHaveBeenCalled();
  });
});
