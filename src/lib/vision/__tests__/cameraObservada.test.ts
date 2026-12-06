import { describe, expect, it } from 'vitest';
import { montarCameraObservada } from '@/lib/vision/cameraObservada';

describe('montarCameraObservada', () => {
  it('declara o processador facial com executor', () => {
    const camera = montarCameraObservada({
      cameraId: 'cam-1',
      fonte: { capturar: () => null },
      agora: () => 1_000,
    });
    expect(camera.processors.map((p) => p.id)).toEqual(['face']);
    expect(camera.executors['face']).toBeTypeOf('function');
  });

  it('sem captura não observa (O2)', () => {
    const camera = montarCameraObservada({
      cameraId: 'cam-1',
      fonte: { capturar: () => null },
      agora: () => 1_000,
    });
    expect(camera.observar()).toBeNull();
  });

  it('frameId é monotônico por câmera (O3)', () => {
    const camera = montarCameraObservada({
      cameraId: 'cam-1',
      fonte: { capturar: () => ({ imagem: 'data:image/jpeg;base64,AAA', largura: 2, altura: 2 }) },
      agora: () => 1_000,
    });
    const ids = [camera.proximoFrameId(), camera.proximoFrameId(), camera.proximoFrameId()];
    expect(ids).toEqual([1, 2, 3]);
  });

  it('observação carrega o relógio injetado', () => {
    let agora = 5_000;
    const camera = montarCameraObservada({
      cameraId: 'cam-1',
      fonte: { capturar: () => ({ imagem: 'data:image/jpeg;base64,AAA', largura: 2, altura: 2 }) },
      agora: () => agora,
    });
    expect(camera.observar()?.capturedAtMs).toBe(5_000);
    agora = 6_000;
    expect(camera.observar()?.capturedAtMs).toBe(6_000);
  });
});
