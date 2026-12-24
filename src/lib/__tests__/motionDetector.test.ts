import { describe, it, expect } from 'vitest';
import { detectMotion, type FrameLike } from '../motionDetector';

function frame(width: number, height: number, r = 0, g = 0, b = 0): FrameLike {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    data[i + 3] = 255;
  }
  return { width, height, data };
}

/** Pinta branco num ret?ngulo, simulando um objeto que se moveu. */
function pinta(base: FrameLike, x0: number, y0: number, w: number, h: number): FrameLike {
  const data = new Uint8ClampedArray(base.data);
  for (let y = y0; y < y0 + h; y += 1) {
    for (let x = x0; x < x0 + w; x += 1) {
      const o = (y * base.width + x) * 4;
      data[o] = 255;
      data[o + 1] = 255;
      data[o + 2] = 255;
    }
  }
  return { width: base.width, height: base.height, data };
}

describe('detectMotion', () => {
  it('frame id?ntico n?o tem movimento', () => {
    const a = frame(40, 40, 10, 10, 10);
    const r = detectMotion(a, frame(40, 40, 10, 10, 10), { step: 1 });
    expect(r).not.toBeNull();
    expect(r?.changedSamples).toBe(0);
    expect(r?.detected).toBe(false);
  });

  it('objeto que se move no frame dispara movimento', () => {
    const referencia = frame(40, 40);
    const atual = pinta(referencia, 10, 10, 20, 20);
    const r = detectMotion(atual, referencia, { step: 1 });
    expect(r?.changedSamples).toBeGreaterThan(0);
    expect(r?.detected).toBe(true);
    expect(r?.ratio).toBeCloseTo(400 / 1600, 5);
  });

  it('mudan?a abaixo do limiar de pixel ? ignorada (ru?do de sensor)', () => {
    const referencia = frame(40, 40, 100, 100, 100);
    const atual = frame(40, 40, 110, 110, 110);
    const r = detectMotion(atual, referencia, { step: 1, pixelThreshold: 25 });
    expect(r?.changedSamples).toBe(0);
    expect(r?.detected).toBe(false);
  });

  it('respeita ratioThreshold: 1% do frame n?o move 5% exigido', () => {
    const referencia = frame(100, 100);
    const atual = pinta(referencia, 0, 0, 5, 5); // 25 pixels = 0,25%
    const r = detectMotion(atual, referencia, { step: 1, ratioThreshold: 0.05 });
    expect(r?.detected).toBe(false);
    expect(detectMotion(atual, referencia, { step: 1, ratioThreshold: 0.001 })?.detected).toBe(
      true
    );
  });

  it('frames de tamanhos diferentes n?o s?o compar?veis (troca de qualidade do stream)', () => {
    expect(detectMotion(frame(40, 40), frame(20, 20), { step: 1 })).toBeNull();
  });

  it('amostragem por step reduz o custo sem perder o sinal', () => {
    const referencia = frame(40, 40);
    const atual = pinta(referencia, 0, 0, 20, 20);
    const r = detectMotion(atual, referencia, { step: 4, ratioThreshold: 0.05 });
    expect(r?.totalSamples).toBe(100);
    expect(r?.detected).toBe(true);
  });
});
