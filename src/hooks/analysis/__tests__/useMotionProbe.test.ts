import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMotionProbe } from '../useMotionProbe';

function frame(width: number, height: number, r = 0): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = r;
    data[i + 2] = r;
    data[i + 3] = 255;
  }
  return { width, height, data, colorSpace: 'srgb' } as ImageData;
}

describe('useMotionProbe', () => {
  it('primeira leitura so vira referencia, sem afirmar movimento', () => {
    const { result } = renderHook(() => useMotionProbe(() => frame(20, 20, 0)));
    expect(result.current.probe()).toBeNull();
  });

  it('detecta movimento quando o frame muda', () => {
    let branco = false;
    const { result } = renderHook(() => useMotionProbe(() => frame(20, 20, branco ? 255 : 0)));
    act(() => {
      result.current.probe();
    });
    branco = true;
    const r = result.current.probe();
    expect(r?.detected).toBe(true);
  });

  it('reset descarta a referencia: proxima leitura volta a ser a primeira', () => {
    const { result } = renderHook(() => useMotionProbe(() => frame(20, 20, 255)));
    act(() => {
      result.current.probe();
    });
    act(() => {
      result.current.reset();
    });
    expect(result.current.probe()).toBeNull();
  });

  it('sem frame nao afirma nada', () => {
    const { result } = renderHook(() => useMotionProbe(() => null));
    expect(result.current.probe()).toBeNull();
  });
});
