import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCameraFrameTap, VALIDADE_QUADRO_PADRAO_MS } from '@/hooks/useCameraFrameTap';

const QUADRO = 'data:image/jpeg;base64,/9j/AAAA';

describe('useCameraFrameTap', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('devolve o último quadro publicado', () => {
    const { result } = renderHook(() => useCameraFrameTap());
    expect(result.current.ultima()).toBeNull();
    act(() => result.current.publicar(QUADRO, 640, 480));
    expect(result.current.ultima()).toMatchObject({ imagem: QUADRO, largura: 640, altura: 480 });
  });

  it('ignora publicação que não é imagem', () => {
    const { result } = renderHook(() => useCameraFrameTap());
    act(() => result.current.publicar(''));
    act(() => result.current.publicar('http://exemplo/x.jpg'));
    expect(result.current.ultima()).toBeNull();
  });

  it('quadro vencido é ausência (T2)', () => {
    const { result } = renderHook(() => useCameraFrameTap(1_000));
    act(() => result.current.publicar(QUADRO));
    act(() => {
      vi.advanceTimersByTime(VALIDADE_QUADRO_PADRAO_MS + 1);
    });
    expect(result.current.ultima()).toBeNull();
  });
});
