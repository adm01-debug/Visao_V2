/**
 * E135 — a lista de pessoas bloqueadas precisa avisar quando nao carregou.
 *
 * Antes, `matchFaceWithRegistered` engolia o erro e devolvia `listType: 'unknown'`:
 * uma pessoa bloqueada passava como anonima na tela ao vivo, sem nenhum aviso.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useStreamFaceDetection, ERRO_LISTA_INDISPONIVEL } from '@/hooks/useStreamFaceDetection';

const loadGalleryMock = vi.fn<() => Promise<unknown[]>>();
const detectFacesMock = vi.fn(async () => [
  { box: { x: 10, y: 10, width: 40, height: 40 }, score: 0.9, descriptor: [0.1, 0.2, 0.3] },
]);

vi.mock('@/hooks/useRealtimeRecognition', () => ({
  loadLocalFaceGallery: () => loadGalleryMock(),
}));

vi.mock('@/hooks/useFaceAPI', () => ({
  useFaceAPI: () => ({
    modelsLoaded: true,
    loadModels: vi.fn(async () => undefined),
    detectFaces: detectFacesMock,
  }),
}));

vi.mock('@/hooks/useFaceRecognitionConfig', () => ({
  useFaceRecognitionConfig: () => ({ config: { matchThreshold: 0.6 } }),
}));

vi.mock('@/lib/faces/localFaceMatch', () => ({
  LOCAL_FACE_MODEL_VERSION: 'v1',
  matchLocalFace: (encoding: number[], entries: unknown[]) => ({
    ok: true,
    outcome: {
      best: entries.length
        ? {
            personId: 'p1',
            personName: 'Fulano',
            listType: 'blocklist',
            verdict: 'identified',
            similarity: 0.9,
          }
        : { verdict: 'unidentified' },
    },
    encoding,
  }),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock('@/lib/alertSounds', () => ({ playAlertSound: vi.fn() }));

function videoFalso() {
  // o hook so toca em videoWidth/videoHeight quando usa a edge; com modelos
  // carregados ele usa detectFaces direto.
  return { videoWidth: 640, videoHeight: 480 } as unknown as HTMLVideoElement;
}

describe('useStreamFaceDetection — lista indisponivel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('preenche error e nao classifica o rosto como conhecido quando a lista falha', async () => {
    loadGalleryMock.mockRejectedValue(new Error('permission denied for table registered_persons'));

    const { result } = renderHook(() =>
      useStreamFaceDetection({ cameraId: 'cam-1', autoStart: false })
    );

    await act(async () => {
      await result.current.processFrame(videoFalso());
    });

    await waitFor(() => expect(result.current.error).toBe(ERRO_LISTA_INDISPONIVEL));
    expect(result.current.faces.every((f) => !f.isKnown)).toBe(true);
  });

  it('nao mostra o aviso quando a lista carrega', async () => {
    loadGalleryMock.mockResolvedValue([{ id: 'p1', personName: 'Fulano', listType: 'blocklist' }]);

    const { result } = renderHook(() =>
      useStreamFaceDetection({ cameraId: 'cam-1', autoStart: false })
    );

    await act(async () => {
      await result.current.processFrame(videoFalso());
    });

    await waitFor(() => expect(result.current.faces.length).toBeGreaterThan(0));
    expect(result.current.error).toBeNull();
  });
});
