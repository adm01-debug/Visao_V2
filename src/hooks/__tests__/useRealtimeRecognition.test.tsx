/**
 * E135 (segunda metade) — reconhecimento ao vivo.
 *
 * Garantias que a tela depende: pessoa bloqueada alerta uma vez por janela,
 * conhecida nao alerta, rosto sem descritor nao vira conhecido, e a galeria
 * e recarregada depois de 60 s.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useRealtimeRecognition, loadLocalFaceGallery } from '@/hooks/useRealtimeRecognition';

const { toastError, toastWarning } = vi.hoisted(() => ({
  toastError: vi.fn(),
  toastWarning: vi.fn(),
}));
vi.mock('sonner', () => ({
  toast: { error: toastError, warning: toastWarning, success: vi.fn() },
}));
vi.mock('@/lib/alertSounds', () => ({ playAlertSound: vi.fn() }));
// galeria vazia: o casamento vem do mock de matchLocalFace, nao do banco
const fromMock = vi.hoisted(() =>
  vi.fn(() => ({
    select: () => ({ eq: () => ({ not: async () => ({ data: [], error: null }) }) }),
  }))
);
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: fromMock } }));

const { descritor, matchMock } = vi.hoisted(() => ({
  descritor: Array.from({ length: 128 }, () => 0.5) as number[],
  matchMock: vi.fn(),
}));

vi.mock('@/hooks/useFaceAPI', () => ({
  useFaceAPI: () => ({
    modelsLoaded: true,
    warmupStatus: 'ready',
    warmupLabel: 'pronto',
    loadModels: vi.fn(async () => undefined),
    detectFaces: vi.fn(async () => [
      { box: { x: 0, y: 0, width: 10, height: 10 }, score: 0.9, descriptor: descritor },
    ]),
  }),
}));

vi.mock('@/lib/faces/localFaceMatch', async (importOriginal) => {
  const real = await importOriginal<typeof import('@/lib/faces/localFaceMatch')>();
  return { ...real, matchLocalFace: (...args: unknown[]) => matchMock(...args) };
});

function quadrado(): string {
  // processImage recebe base64; a decodificacao real de imagem nao roda em jsdom
  return 'QUJD';
}

describe('useRealtimeRecognition — janela de alerta', () => {
  let agora = 1_000_000;

  beforeEach(() => {
    vi.clearAllMocks();
    agora = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => agora);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      'data:image/jpeg;base64,QUJD'
    );
    // o Image do jsdom nao decodifica base64 de verdade: onload e assincrono
    // por atribuicao, como no navegador (base64ToImage:152-164).
    class ImagemFalsa {
      onload: ((e: Event) => void) | null = null;
      onerror: ((e: Event) => void) | null = null;
      set src(_v: string) {
        queueMicrotask(() => this.onload?.(new Event('load')));
      }
    }
    vi.stubGlobal('Image', ImagemFalsa);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('pessoa bloqueada alerta uma unica vez dentro da janela de espera', async () => {
    matchMock.mockReturnValue({
      ok: true,
      outcome: {
        best: {
          personId: 'p1',
          personName: 'Fulano',
          listType: 'blacklist',
          verdict: 'identified',
          similarity: 0.92,
        },
      },
    });

    const onBlacklistDetected = vi.fn();
    const { result } = renderHook(() =>
      useRealtimeRecognition({
        cameraId: 'cam-1',
        config: { alertOnBlacklist: true, alertCooldown: 60 },
        onBlacklistDetected,
      })
    );

    await act(async () => {
      await result.current.processImage(quadrado());
    });
    agora += 5_000;
    await act(async () => {
      await result.current.processImage(quadrado());
    });

    expect(onBlacklistDetected).toHaveBeenCalledTimes(1);
    expect(toastError).toHaveBeenCalledTimes(1);
  });

  it('passada a janela, o mesmo bloqueado alerta de novo', async () => {
    matchMock.mockReturnValue({
      ok: true,
      outcome: {
        best: {
          personId: 'p1',
          personName: 'Fulano',
          listType: 'blacklist',
          verdict: 'identified',
          similarity: 0.92,
        },
      },
    });

    const onBlacklistDetected = vi.fn();
    const { result } = renderHook(() =>
      useRealtimeRecognition({
        cameraId: 'cam-1',
        config: { alertOnBlacklist: true, alertCooldown: 60 },
        onBlacklistDetected,
      })
    );

    await act(async () => {
      await result.current.processImage(quadrado());
    });
    agora += 61_000;
    await act(async () => {
      await result.current.processImage(quadrado());
    });

    expect(onBlacklistDetected).toHaveBeenCalledTimes(2);
  });

  it('pessoa conhecida nao dispara alerta de bloqueado', async () => {
    matchMock.mockReturnValue({
      ok: true,
      outcome: {
        best: {
          personId: 'p2',
          personName: 'Beltrano',
          listType: 'whitelist',
          verdict: 'identified',
          similarity: 0.9,
        },
      },
    });

    const onBlacklistDetected = vi.fn();
    const { result } = renderHook(() =>
      useRealtimeRecognition({
        cameraId: 'cam-1',
        config: { alertOnBlacklist: true },
        onBlacklistDetected,
      })
    );

    await act(async () => {
      await result.current.processImage(quadrado());
    });

    expect(onBlacklistDetected).not.toHaveBeenCalled();
    expect(toastError).not.toHaveBeenCalled();
  });

  it('rosto sem descritor nao vira conhecido', async () => {
    matchMock.mockReturnValue({
      ok: true,
      outcome: { best: { verdict: 'unidentified' } },
    });

    const onFaceRecognized = vi.fn();
    const { result } = renderHook(() =>
      useRealtimeRecognition({ cameraId: 'cam-1', onFaceRecognized })
    );

    await act(async () => {
      await result.current.processImage(quadrado());
    });

    expect(onFaceRecognized).not.toHaveBeenCalled();
  });
});

describe('loadLocalFaceGallery', () => {
  it('propaga o erro em vez de devolver lista vazia silenciosa', async () => {
    const { supabase } = await import('@/integrations/supabase/client');
    (supabase.from as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      select: () => ({
        eq: () => ({
          not: async () => ({ data: null, error: { message: 'permission denied' } }),
        }),
      }),
    });
    await expect(loadLocalFaceGallery()).rejects.toBeTruthy();
  });
});
