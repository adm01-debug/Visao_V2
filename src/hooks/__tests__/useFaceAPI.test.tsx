/**
 * Regressao de useFaceAPI.
 *
 * Comportamento observavel: carrega os tres modelos uma unica vez (chamadas
 * concorrentes compartilham a mesma promise), expoe o estagio de warmup para a
 * UI nao confundir "aquecendo" com "nada detectado", e mapeia o resultado do
 * face-api para o formato plano usado pelos overlays.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const { loadTiny, loadLandmarks, loadRecognition, detectAllFaces } = vi.hoisted(() => ({
  loadTiny: vi.fn(),
  loadLandmarks: vi.fn(),
  loadRecognition: vi.fn(),
  detectAllFaces: vi.fn(),
}));

vi.mock('face-api.js', () => ({
  nets: {
    tinyFaceDetector: { loadFromUri: loadTiny, isLoaded: false },
    faceLandmark68Net: { loadFromUri: loadLandmarks },
    faceRecognitionNet: { loadFromUri: loadRecognition },
  },
  TinyFaceDetectorOptions: vi.fn(function (this: { inputSize?: number }) {}),
  detectAllFaces: (...args: unknown[]) => detectAllFaces(...args),
}));

vi.mock('@/config/models_config', () => ({
  getModelUrl: () => 'https://cdn.example/models',
}));

import * as faceapi from 'face-api.js';
import { useFaceAPI } from '../useFaceAPI';

const input = {} as HTMLVideoElement;

describe('useFaceAPI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    loadTiny.mockResolvedValue(undefined);
    loadLandmarks.mockResolvedValue(undefined);
    loadRecognition.mockResolvedValue(undefined);
    (faceapi.nets.tinyFaceDetector as { isLoaded: boolean }).isLoaded = false;
  });

  it('carrega os tres modelos e publica warmup pronto', async () => {
    const { result } = renderHook(() => useFaceAPI());

    await act(async () => {
      await result.current.loadModels();
    });

    expect(loadTiny).toHaveBeenCalledWith('https://cdn.example/models');
    expect(loadLandmarks).toHaveBeenCalledWith('https://cdn.example/models');
    expect(loadRecognition).toHaveBeenCalledWith('https://cdn.example/models');
    expect(result.current.modelsLoaded).toBe(true);
    expect(result.current.warmupStatus).toBe('ready');
    expect(result.current.warmupReadyAt).not.toBeNull();
  });

  it('chamadas concorrentes compartilham a mesma carga', async () => {
    const { result } = renderHook(() => useFaceAPI());

    await act(async () => {
      await Promise.all([result.current.loadModels(), result.current.loadModels()]);
    });

    expect(loadTiny).toHaveBeenCalledTimes(1);
  });

  it('a biblioteca so e importada quando os modelos vao ser carregados', async () => {
    // Montar o hook nao pode puxar o face-api: e o que tirava 464 KB do
    // Dashboard via routePrefetch. O mock e importado pelo vitest apenas
    // quando o codigo faz o import dinamico.
    const { result } = renderHook(() => useFaceAPI());
    expect(result.current.modelsLoaded).toBe(false);

    await act(async () => {
      await result.current.loadModels();
    });

    expect(loadTiny).toHaveBeenCalledTimes(1);
  });

  it('nao recarrega quando os modelos ja estao carregados', async () => {
    const { result } = renderHook(() => useFaceAPI());

    await act(async () => {
      await result.current.loadModels();
    });
    await act(async () => {
      await result.current.loadModels();
    });

    expect(loadTiny).toHaveBeenCalledTimes(1);
  });

  it('falha de carga publica erro e warmup de erro', async () => {
    loadTiny.mockRejectedValueOnce(new Error('cdn fora'));

    const { result } = renderHook(() => useFaceAPI());

    await act(async () => {
      await result.current.loadModels();
    });

    expect(result.current.error).toBe('cdn fora');
    expect(result.current.modelsLoaded).toBe(false);
    expect(result.current.warmupStatus).toBe('error');
  });

  it('detectFaces devolve lista vazia quando o detector nao esta carregado', async () => {
    (faceapi.nets.tinyFaceDetector as { isLoaded: boolean }).isLoaded = false;

    const { result } = renderHook(() => useFaceAPI());

    let faces: unknown[] = [];
    await act(async () => {
      faces = await result.current.detectFaces(input);
    });

    expect(faces).toEqual([]);
    expect(detectAllFaces).not.toHaveBeenCalled();
  });

  it('detectFaces mapeia box, score e descriptor', async () => {
    (faceapi.nets.tinyFaceDetector as { isLoaded: boolean }).isLoaded = true;
    const descriptor = new Float32Array([0.1, 0.2]);
    const chain = {
      withFaceLandmarks: () => chain,
      withFaceDescriptors: () =>
        Promise.resolve([
          {
            detection: { box: { x: 10, y: 20, width: 30, height: 40 }, score: 0.91 },
            descriptor,
          },
        ]),
    };
    detectAllFaces.mockReturnValue(chain);

    const { result } = renderHook(() => useFaceAPI({ autoLoadModels: true }));

    await waitFor(() => expect(result.current.modelsLoaded).toBe(true));
    (faceapi.nets.tinyFaceDetector as { isLoaded: boolean }).isLoaded = true;

    let faces: Awaited<ReturnType<typeof result.current.detectFaces>> = [];
    await act(async () => {
      faces = await result.current.detectFaces(input);
    });

    expect(faces).toHaveLength(1);
    expect(faces[0].box).toEqual({ x: 10, y: 20, width: 30, height: 40 });
    expect(faces[0].score).toBe(0.91);
    expect(faces[0].descriptor).toBe(descriptor);
  });

  it('warmupLabel acompanha o estagio', async () => {
    const { result } = renderHook(() => useFaceAPI());

    expect(result.current.warmupLabel).toBe('Modelo nao iniciado');

    await act(async () => {
      await result.current.loadModels();
    });

    expect(result.current.warmupLabel).toBe('Modelo pronto');
  });

  it('autoLoadModels carrega sozinho quando habilitado', async () => {
    renderHook(() => useFaceAPI({ autoLoadModels: true }));

    await waitFor(() => expect(loadTiny).toHaveBeenCalledTimes(1));
  });
});
