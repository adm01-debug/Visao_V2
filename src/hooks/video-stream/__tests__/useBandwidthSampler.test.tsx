/**
 * E145 — a tela de banda precisa de amostra real do player: 1 linha por minuto
 * de reprodução, montada a partir dos bytes dos fragmentos HLS.
 */
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useRef } from 'react';
import { JANELA_AMOSTRA_MS, useBandwidthSampler } from '../useBandwidthSampler';

function montar(opcoes: { cameraId?: string | null; ativo?: boolean } = {}) {
  const gravar = vi.fn().mockResolvedValue(true);
  let relogio = 0;
  const agora = () => relogio;
  const { result } = renderHook(() => {
    const ativoRef = useRef(opcoes.ativo ?? true);
    ativoRef.current = opcoes.ativo ?? true;
    return {
      ativoRef,
      ...useBandwidthSampler({
        cameraId: 'cameraId' in opcoes ? opcoes.cameraId : 'cam-1',
        ativoRef,
        resolution: '1920x1080',
        gravar,
        agora,
      }),
    };
  });
  const avancar = (ms: number) => {
    relogio += ms;
  };
  return { result, gravar, avancar };
}

describe('useBandwidthSampler (E145)', () => {
  it('3 minutos de reprodução geram exatamente 3 amostras', async () => {
    const { result, gravar, avancar } = montar();

    // 180 fragmentos de 1 segundo (~500 KB). O 1º abre a janela e o 181º
    // fecharia a 3ª — o loop cobre as duas primeiras janelas completas.
    for (let s = 1; s <= 180; s += 1) {
      avancar(1000);
      result.current.registrarFragmento(500_000);
    }
    // O último fragmento fecha a 3ª janela ao cruzar os 3 minutos.
    avancar(1000);
    result.current.registrarFragmento(500_000);
    await Promise.resolve();

    expect(gravar).toHaveBeenCalledTimes(3);
    expect(gravar.mock.calls[0][0]).toMatchObject({
      camera_id: 'cam-1',
      bytes_received: 30_500_000,
      bitrate_kbps: 4067,
      window_seconds: 60,
      resolution: '1920x1080',
      stream_type: 'hls',
    });
  });

  it('uma janela longa vira uma única amostra, nunca várias', async () => {
    const { result, gravar, avancar } = montar();
    result.current.registrarFragmento(1_200_000);
    avancar(3 * JANELA_AMOSTRA_MS);
    result.current.registrarFragmento(1_200_000);
    await Promise.resolve();
    expect(gravar).toHaveBeenCalledTimes(1);
    expect(gravar.mock.calls[0][0].bytes_received).toBe(2_400_000);
  });

  it('não grava sem camera_id, com player parado ou em aba oculta', async () => {
    const semCamera = montar({ cameraId: null });
    semCamera.result.current.registrarFragmento(90_000);
    semCamera.avancar(61_000);
    semCamera.result.current.registrarFragmento(90_000);
    await Promise.resolve();
    expect(semCamera.gravar).not.toHaveBeenCalled();

    const parado = montar({ ativo: false });
    parado.result.current.registrarFragmento(90_000);
    parado.avancar(61_000);
    parado.result.current.registrarFragmento(90_000);
    await Promise.resolve();
    expect(parado.gravar).not.toHaveBeenCalled();
  });

  it('falha ao gravar não propaga erro para o player', async () => {
    const { result, gravar, avancar } = montar();
    gravar.mockRejectedValue(new Error('offline'));
    result.current.registrarFragmento(90_000);
    avancar(61_000);
    expect(() => result.current.registrarFragmento(90_000)).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();
  });
});
