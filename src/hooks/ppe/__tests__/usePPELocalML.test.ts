import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { usePPELocalML } from '../usePPELocalML';

/**
 * O heuristico antigo lia classes que o COCO-SSD nao tem como EPI: capacete =
 * `sports ball/bowl/frisbee/hat`, colete = `backpack`, oculos = `cell phone`.
 * Ele declarava `missing` (violacao de seguranca) com base em palpite. N-072:
 * o heuristico nao pode mais emitir `detected` nem `missing`; sem modelo de EPI
 * dedicado a resposta correta e `unknown`, explicitamente heuristico.
 */
describe('usePPELocalML — sem falso positivo nem falso negativo (N-072)', () => {
  const detect = async (objects: unknown[]) => {
    const { result } = renderHook(() => usePPELocalML());
    return result.current.detectWithLocalML(
      {} as HTMLVideoElement,
      { x: 10, y: 10, width: 100, height: 200 },
      objects as never,
      ['helmet', 'vest', 'goggles', 'mask', 'gloves', 'boots']
    );
  };

  it('nao confunde sports ball/frisbee com capacete', async () => {
    const items = await detect([
      { class: 'sports ball', bbox: [20, 12, 20, 20] },
      { class: 'frisbee', bbox: [30, 14, 10, 10] },
    ]);
    expect(items.find((i) => i.type === 'helmet')?.status).toBe('unknown');
  });

  it('nao declara nenhum EPI detectado ou ausente sem modelo dedicado', async () => {
    const items = await detect([
      { class: 'person', bbox: [10, 10, 100, 200] },
      { class: 'backpack', bbox: [30, 70, 20, 40] },
    ]);
    expect(items).toHaveLength(6);
    expect(items.every((i) => i.status === 'unknown')).toBe(true);
    expect(items.every((i) => i.detectionMethod === 'heuristic')).toBe(true);
  });
});
