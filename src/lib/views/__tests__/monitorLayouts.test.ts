/**
 * N-030: `docs/LAYOUTS.md:34-41` e `docs/VIDEO_STREAMING.md:80-89` descrevem os
 * mesmos seis layouts de grade e o sistema oferecia quatro — faltavam o
 * **Dual (2x1)** e o **Six (3x2)**.
 *
 * E o tipo `MonitorLayout` com o mapa `LAYOUT_SLOTS` estava escrito DUAS vezes
 * (`hooks/useMonitorGroups.ts` e `lib/views/favoriteViewRestore.ts`), mais a
 * lista à mão no editor e a função de classe de grade num quarto arquivo.
 * Estes testes travam a fonte única e a paridade com os dois documentos.
 */
import { describe, it, expect } from 'vitest';
import {
  MONITOR_LAYOUTS,
  LAYOUT_SLOTS,
  LAYOUT_LABELS,
  gridClassDoLayout,
  ehMonitorLayout,
  layoutOuPadrao,
  type MonitorLayout,
} from '@/lib/views/monitorLayouts';
import { LAYOUT_SLOTS as SLOTS_DO_HOOK } from '@/hooks/useMonitorGroups';
import {
  LAYOUT_SLOTS as SLOTS_DO_RESTORE,
  MONITOR_LAYOUTS as LISTA_DO_RESTORE,
  isMonitorLayout,
  layoutCapacity,
} from '@/lib/views/favoriteViewRestore';

/** Os seis de grade que os dois documentos descrevem, com a contagem deles. */
const DOS_DOCUMENTOS: Array<[MonitorLayout, number]> = [
  ['1x1', 1],
  ['2x1', 2],
  ['2x2', 4],
  ['3x2', 6],
  ['3x3', 9],
  ['4x4', 16],
];

describe('paridade com docs/LAYOUTS.md e docs/VIDEO_STREAMING.md', () => {
  it('os seis layouts de grade existem com a contagem de câmeras do doc', () => {
    for (const [layout, celulas] of DOS_DOCUMENTOS) {
      expect(MONITOR_LAYOUTS, `${layout} ausente`).toContain(layout);
      expect(LAYOUT_SLOTS[layout], `${layout} com contagem errada`).toBe(celulas);
    }
  });

  it('2x1 e 3x2 eram os que faltavam', () => {
    expect(LAYOUT_SLOTS['2x1']).toBe(2);
    expect(LAYOUT_SLOTS['3x2']).toBe(6);
  });

  it('os layouts de destaque que o produto já tinha continuam', () => {
    expect(LAYOUT_SLOTS['1+5']).toBe(6);
    expect(LAYOUT_SLOTS['2+8']).toBe(10);
  });

  it('nenhum layout excede o teto de 32 slots do banco', () => {
    for (const l of MONITOR_LAYOUTS) expect(LAYOUT_SLOTS[l]).toBeLessThanOrEqual(32);
  });
});

describe('fonte única', () => {
  it('useMonitorGroups e favoriteViewRestore reexportam o MESMO mapa', () => {
    expect(SLOTS_DO_HOOK).toBe(LAYOUT_SLOTS);
    expect(SLOTS_DO_RESTORE).toBe(LAYOUT_SLOTS);
    expect(LISTA_DO_RESTORE).toBe(MONITOR_LAYOUTS);
  });

  it('as funções antigas de favoriteViewRestore enxergam os layouts novos', () => {
    expect(isMonitorLayout('2x1')).toBe(true);
    expect(isMonitorLayout('3x2')).toBe(true);
    expect(layoutCapacity('3x2')).toBe(6);
  });

  it('todo layout tem rótulo e classe de grade — nada fica sem', () => {
    for (const l of MONITOR_LAYOUTS) {
      expect(LAYOUT_LABELS[l], `${l} sem rótulo`).toBeTruthy();
      expect(gridClassDoLayout(l), `${l} sem grade`).toContain('grid-cols');
    }
    expect(Object.keys(LAYOUT_SLOTS).sort()).toEqual([...MONITOR_LAYOUTS].sort());
    expect(Object.keys(LAYOUT_LABELS).sort()).toEqual([...MONITOR_LAYOUTS].sort());
  });

  it('a ordem de exibição vai do menor ao maior, com destaque no fim', () => {
    expect([...MONITOR_LAYOUTS]).toEqual(['1x1', '2x1', '2x2', '3x2', '3x3', '4x4', '1+5', '2+8']);
  });

  it('todo layout colapsa em telas estreitas — mosaico de 16 no celular não serve', () => {
    for (const l of MONITOR_LAYOUTS) {
      const classe = gridClassDoLayout(l);
      const colunasBase = /grid-cols-(\d)/.exec(classe)?.[1];
      expect(Number(colunasBase), `${l} começa com coluna demais`).toBeLessThanOrEqual(2);
    }
  });
});

describe('validação de valor vindo de fora', () => {
  it('aceita os oito e recusa o resto', () => {
    for (const l of MONITOR_LAYOUTS) expect(ehMonitorLayout(l)).toBe(true);
    expect(ehMonitorLayout('5x5')).toBe(false);
    expect(ehMonitorLayout('')).toBe(false);
    expect(ehMonitorLayout(null)).toBe(false);
    expect(ehMonitorLayout(4)).toBe(false);
    expect(ehMonitorLayout('toString')).toBe(false);
  });

  it('valor inválido cai para 2x2 em vez de quebrar a tela', () => {
    expect(layoutOuPadrao('5x5')).toBe('2x2');
    expect(layoutOuPadrao(undefined)).toBe('2x2');
    expect(layoutOuPadrao('3x2')).toBe('3x2');
  });

  it('classe de grade de valor desconhecido não devolve vazio', () => {
    expect(gridClassDoLayout('9x9')).toContain('grid-cols');
  });
});
