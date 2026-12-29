import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';

const { invokeMock } = vi.hoisted(() => ({ invokeMock: vi.fn() }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: invokeMock } },
}));

import { useCameraVault } from '@/hooks/useCameraVault';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useCameraVault', () => {
  it('inicia sem erro e sem loading', () => {
    const { result } = renderHook(() => useCameraVault());
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('audit chama a edge camera-credentials-vault com action audit', async () => {
    invokeMock.mockResolvedValue({ data: { ok: true, cameras: [] }, error: null });
    const { result } = renderHook(() => useCameraVault());

    await act(async () => {
      await result.current.audit();
    });

    expect(invokeMock).toHaveBeenCalledWith('camera-credentials-vault', {
      body: { action: 'audit' },
    });
  });

  it('audit devolve as cameras encontradas', async () => {
    const row = {
      camera_id: 'cam-1',
      camera_name: 'Portao',
      user_id: 'u-1',
      masked_url: 'rtsp://***',
      stream_url: 'rtsp://real',
    };
    invokeMock.mockResolvedValue({ data: { ok: true, cameras: [row] }, error: null });
    const { result } = renderHook(() => useCameraVault());

    let cameras: unknown[] = [];
    await act(async () => {
      cameras = await result.current.audit();
    });

    expect(cameras).toEqual([row]);
  });

  it('audit devolve lista vazia quando a edge responde sem cameras', async () => {
    invokeMock.mockResolvedValue({ data: { ok: true }, error: null });
    const { result } = renderHook(() => useCameraVault());

    let cameras: unknown[] = [];
    await act(async () => {
      cameras = await result.current.audit();
    });

    expect(cameras).toEqual([]);
  });

  it('storeCredentials envia action store com camera_id e stream_url', async () => {
    invokeMock.mockResolvedValue({ data: { ok: true }, error: null });
    const { result } = renderHook(() => useCameraVault());

    await act(async () => {
      await result.current.storeCredentials('cam-1', 'rtsp://admin:pw@10.0.0.1/live');
    });

    expect(invokeMock).toHaveBeenCalledWith('camera-credentials-vault', {
      body: { action: 'store', camera_id: 'cam-1', stream_url: 'rtsp://admin:pw@10.0.0.1/live' },
    });
  });

  it('storePtzPassword usa action propria do cofre', async () => {
    invokeMock.mockResolvedValue({ data: { ok: true }, error: null });
    const { result } = renderHook(() => useCameraVault());

    await act(async () => {
      await result.current.storePtzPassword('cam-2', 'segredo');
    });

    expect(invokeMock).toHaveBeenCalledWith('camera-credentials-vault', {
      body: { action: 'store_ptz', camera_id: 'cam-2', password: 'segredo' },
    });
  });

  it('migrateBatch usa limite padrao de 50', async () => {
    invokeMock.mockResolvedValue({
      data: { ok: true, migrated: 0, failed: 0, total: 0 },
      error: null,
    });
    const { result } = renderHook(() => useCameraVault());

    await act(async () => {
      await result.current.migrateBatch();
    });

    expect(invokeMock).toHaveBeenCalledWith('camera-credentials-vault', {
      body: { action: 'migrate_batch', limit: 50 },
    });
  });

  it('migrateBatch aceita limite customizado', async () => {
    invokeMock.mockResolvedValue({
      data: { ok: true, migrated: 3, failed: 1, total: 4 },
      error: null,
    });
    const { result } = renderHook(() => useCameraVault());

    let res: { migrated: number; failed: number; total: number } | undefined;
    await act(async () => {
      res = await result.current.migrateBatch(10);
    });

    expect(invokeMock).toHaveBeenCalledWith('camera-credentials-vault', {
      body: { action: 'migrate_batch', limit: 10 },
    });
    expect(res).toEqual({ ok: true, migrated: 3, failed: 1, total: 4 });
  });

  it('expõe o erro da edge e propaga a excecao', async () => {
    invokeMock.mockResolvedValue({ data: null, error: { message: 'nao autorizado' } });
    const { result } = renderHook(() => useCameraVault());

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.storeCredentials('cam-1', 'rtsp://x');
      } catch (e) {
        caught = e;
      }
    });

    expect(caught).toBeTruthy();
    expect(result.current.error).toBe('nao autorizado');
    expect(result.current.loading).toBe(false);
  });

  it('propaga erro de negocio devolvido no corpo da resposta', async () => {
    invokeMock.mockResolvedValue({ data: { error: 'camera_nao_encontrada' }, error: null });
    const { result } = renderHook(() => useCameraVault());

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.storePtzPassword('cam-x', 'p');
      } catch (e) {
        caught = e;
      }
    });

    expect(caught).toBeTruthy();
    expect(result.current.error).toBe('camera_nao_encontrada');
  });

  it('usa unknown_error quando o erro nao e instancia de Error', async () => {
    invokeMock.mockRejectedValue('falha crua');
    const { result } = renderHook(() => useCameraVault());

    let caught: unknown;
    await act(async () => {
      try {
        await result.current.audit();
      } catch (e) {
        caught = e;
      }
    });

    expect(caught).toBeTruthy();
    expect(result.current.error).toBe('unknown_error');
  });

  it('limpa o erro anterior a cada nova chamada', async () => {
    invokeMock.mockResolvedValueOnce({ data: null, error: { message: 'boom' } });
    const { result } = renderHook(() => useCameraVault());

    await act(async () => {
      try {
        await result.current.audit();
      } catch {
        /* esperado */
      }
    });
    expect(result.current.error).toBe('boom');

    invokeMock.mockResolvedValueOnce({ data: { ok: true, cameras: [] }, error: null });
    await act(async () => {
      await result.current.audit();
    });
    expect(result.current.error).toBeNull();
  });

  it('desliga o loading mesmo quando a chamada falha', async () => {
    invokeMock.mockResolvedValue({ data: null, error: { message: 'x' } });
    const { result } = renderHook(() => useCameraVault());

    await act(async () => {
      try {
        await result.current.audit();
      } catch {
        /* esperado */
      }
    });

    expect(result.current.loading).toBe(false);
  });

  describe('E144 — publicar a câmera no servidor de vídeo', () => {
    it('devolve published:false quando o servidor de vídeo não respondeu', async () => {
      invokeMock.mockResolvedValue({
        data: {
          ok: true,
          credential_id: 'cred-1',
          published: false,
          substream_url: null,
          motivo: 'media_server_unavailable',
        },
        error: null,
      });
      const { result } = renderHook(() => useCameraVault());

      let res: { published: boolean; motivo?: string } | undefined;
      await act(async () => {
        res = await result.current.storeCredentials('cam-1', 'rtsp://10.0.0.5/stream');
      });

      // O cadastro não falha: a credencial foi guardada e a tela oferece "Tentar de novo".
      expect(res?.published).toBe(false);
      expect(res?.motivo).toBe('media_server_unavailable');
      expect(result.current.error).toBeNull();
      expect(invokeMock).toHaveBeenCalledWith('camera-credentials-vault', {
        body: { action: 'store', camera_id: 'cam-1', stream_url: 'rtsp://10.0.0.5/stream' },
      });
    });

    it('despublica a camera no servidor de video ao solicitar a remocao', async () => {
      invokeMock.mockResolvedValue({ data: { ok: true, removed: true }, error: null });
      const { result } = renderHook(() => useCameraVault());

      let res: { ok: boolean; removed: boolean } | undefined;
      await act(async () => {
        res = await result.current.unpublishCamera('cam-2');
      });

      expect(res?.removed).toBe(true);
      expect(invokeMock).toHaveBeenCalledWith('camera-credentials-vault', {
        body: { action: 'unpublish', camera_id: 'cam-2' },
      });
    });
  });
});
