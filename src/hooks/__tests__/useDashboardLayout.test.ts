import { describe, expect, it } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDashboardLayout } from '../useDashboardLayout';

/**
 * O painel "Personalizar" do dashboard mostrava os switches e nada reagia a
 * eles: `DashboardV2` descartava `visibleWidgets` (`_visibleWidgets`) e os ids
 * do menu (`stats`) nao correspondiam a nenhum bloco renderizado.
 */
describe('useDashboardLayout', () => {
  it('expõe os ids que o dashboard realmente renderiza', () => {
    const { result } = renderHook(() => useDashboardLayout());
    const ids = result.current.widgets.map((w) => w.id);
    expect(ids).toEqual(['priority', 'cameras', 'map', 'trends', 'by-camera', 'alerts']);
    ids.forEach((id) => expect(result.current.isWidgetVisible(id)).toBe(true));
  });

  it('desligar um widget esconde só ele e persiste', () => {
    const { result } = renderHook(() => useDashboardLayout());
    act(() => result.current.toggleWidget('map'));
    expect(result.current.isWidgetVisible('map')).toBe(false);
    expect(result.current.isWidgetVisible('cameras')).toBe(true);
    expect(result.current.visibleWidgets.map((w) => w.id)).not.toContain('map');
    expect(localStorage.getItem('dashboard-widget-layout')).toContain(
      '"id":"map","label":"Mapa das Câmeras","visible":false'
    );
  });

  it('reordenar muda a ordem persistida', () => {
    const { result } = renderHook(() => useDashboardLayout());
    act(() => result.current.reorderWidgets(0, 2));
    expect(result.current.widgets.map((w) => w.id).slice(0, 3)).toEqual([
      'cameras',
      'map',
      'priority',
    ]);
  });
});
