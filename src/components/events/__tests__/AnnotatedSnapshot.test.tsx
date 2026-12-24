import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { toPixelBoxes } from '@/lib/snapshotAnnotator';
import { AnnotatedSnapshot } from '../AnnotatedSnapshot';

const strokeRects: number[][] = [];

const ctxFalso = {
  lineWidth: 0,
  strokeStyle: '',
  fillStyle: '',
  font: '',
  textBaseline: '',
  globalAlpha: 1,
  drawImage: vi.fn(),
  strokeRect: (x: number, y: number, w: number, h: number) => {
    strokeRects.push([x, y, w, h]);
  },
  measureText: () => ({ width: 10 }),
  fillRect: vi.fn(),
  fillText: vi.fn(),
};

class ImagemFalsa {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  crossOrigin = '';
  naturalWidth = 640;
  naturalHeight = 360;
  width = 640;
  height = 360;
  set src(_valor: string) {
    queueMicrotask(() => this.onload?.());
  }
}

describe('toPixelBoxes', () => {
  it('converte a caixa normalizada para pixel', () => {
    const caixas = toPixelBoxes([{ x: 0.1, y: 0.5, width: 0.2, height: 0.25 }], {
      width: 640,
      height: 360,
    });
    expect(caixas).toHaveLength(1);
    expect(caixas[0]).toMatchObject({ x: 64, y: 180, w: 128, h: 90 });
  });

  it('descarta caixa sem número finito, com área zero e que passa da borda', () => {
    const caixas = toPixelBoxes(
      [
        { x: 0.1, y: 0.1, width: 0, height: 0.2 },
        { x: Number.NaN, y: 0.1, width: 0.2, height: 0.2 },
        null,
        undefined,
        { x: 0.9, y: 0.9, width: 0.5, height: 0.5 },
      ],
      { width: 640, height: 360 }
    );
    expect(caixas).toHaveLength(1);
    // A caixa que passa da borda e cortada; o corte gera fração, então arredonda.
    expect({
      x: Math.round(caixas[0].x),
      y: Math.round(caixas[0].y),
      w: Math.round(caixas[0].w),
      h: Math.round(caixas[0].h),
    }).toEqual({ x: 576, y: 324, w: 64, h: 36 });
  });

  it('devolve vazio quando o frame não tem dimensão', () => {
    expect(
      toPixelBoxes([{ x: 0.1, y: 0.1, width: 0.2, height: 0.2 }], { width: 0, height: 0 })
    ).toEqual([]);
  });
});

describe('AnnotatedSnapshot', () => {
  beforeEach(() => {
    strokeRects.length = 0;
    vi.stubGlobal('Image', ImagemFalsa);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctxFalso as unknown as CanvasRenderingContext2D
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('desenha a caixa em pixel sobre o snapshot', async () => {
    render(
      <AnnotatedSnapshot
        imageUrl="https://bucket/snap.jpg"
        boxes={[{ x: 0.25, y: 0.25, width: 0.5, height: 0.5, label: 'person', confidence: 0.91 }]}
        alt="Ocorrência"
        className="h-16 w-24"
      />
    );

    await waitFor(() => expect(strokeRects).toHaveLength(1));
    expect(strokeRects[0]).toEqual([160, 90, 320, 180]);
    expect(ctxFalso.fillText).toHaveBeenCalledWith(
      'person 91%',
      expect.any(Number),
      expect.any(Number)
    );
  });

  it('sem caixa mostra a imagem crua, sem canvas', () => {
    const { container } = render(
      <AnnotatedSnapshot imageUrl="https://bucket/snap.jpg" boxes={[]} alt="Ocorrência" />
    );
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector('img')?.getAttribute('src')).toBe('https://bucket/snap.jpg');
  });

  it('sem snapshot mostra o aviso em vez de imagem quebrada', () => {
    const { getByText } = render(<AnnotatedSnapshot imageUrl={null} boxes={[]} alt="Ocorrência" />);
    expect(getByText('Sem snapshot')).toBeTruthy();
  });
});
