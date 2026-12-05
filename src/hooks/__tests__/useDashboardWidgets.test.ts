import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useDashboardWidgets } from '../useDashboardWidgets';
import { DEFAULT_LAYOUT } from '@/types/widgets';

describe('useDashboardWidgets', () => {
  it('começa com o layout padrão', () => {
    const { result } = renderHook(() => useDashboardWidgets('user-1'));
    expect(result.current.widgets.map((w) => w.type)).toEqual(
      DEFAULT_LAYOUT.widgets.map((w) => w.type)
    );
  });

  it('adiciona um widget do catálogo e não duplica o mesmo tipo', () => {
    const { result } = renderHook(() => useDashboardWidgets('user-1'));
    act(() => result.current.addWidget('system-health'));
    act(() => result.current.addWidget('system-health'));
    expect(result.current.widgets.filter((w) => w.type === 'system-health')).toHaveLength(1);
  });

  it('remove, redimensiona e persiste por usuário', () => {
    const { result } = renderHook(() => useDashboardWidgets('user-1'));
    const alvo = result.current.widgets[0]!;
    act(() => result.current.removeWidget(alvo.id));
    expect(result.current.widgets.some((w) => w.id === alvo.id)).toBe(false);
    act(() => result.current.resetWidgets());
    act(() => result.current.resizeWidget(result.current.widgets[0]!.id, { cols: 2, rows: 2 }));
    expect(result.current.widgets[0]!.size).toEqual({ cols: 2, rows: 2 });
    const salvo = JSON.parse(localStorage.getItem('dashboard-widgets:user-1')!);
    expect(salvo[0].size).toEqual({ cols: 2, rows: 2 });
    // outro usuário não herda
    expect(localStorage.getItem('dashboard-widgets:user-2')).toBeNull();
  });

  it('reordena pela lista de ids', () => {
    const { result } = renderHook(() => useDashboardWidgets('user-1'));
    const ids = result.current.widgets.map((w) => w.id).reverse();
    act(() => result.current.reorderWidgets(ids));
    expect(result.current.widgets.map((w) => w.id)).toEqual(ids);
  });
});
