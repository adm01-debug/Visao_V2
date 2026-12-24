/**
 * VISÃO - Widgets do dashboard (catálogo + instâncias)
 *
 * O catálogo (`WIDGET_CATALOG`), o renderizador (`WidgetRenderer`) e os 9
 * widgets de `src/components/widgets/` existiam e nunca eram importados por
 * ninguém: o dashboard não tinha como adicionar, remover ou reorganizar um
 * widget. Este hook é a única fonte das instâncias (persistidas por usuário no
 * localStorage) e devolve a lista já ordenada pela posição.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_LAYOUT,
  WIDGET_CATALOG,
  type WidgetInstance,
  type WidgetSize,
  type WidgetType,
} from '@/types/widgets';

const STORAGE_PREFIX = 'dashboard-widgets:';

const ordenar = (widgets: WidgetInstance[]): WidgetInstance[] =>
  [...widgets].sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x);

function carregar(userId: string | null): WidgetInstance[] {
  if (!userId) return DEFAULT_LAYOUT.widgets;
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + userId);
    if (!raw) return DEFAULT_LAYOUT.widgets;
    const parsed = JSON.parse(raw) as WidgetInstance[];
    return Array.isArray(parsed) && parsed.length > 0 ? ordenar(parsed) : DEFAULT_LAYOUT.widgets;
  } catch {
    return DEFAULT_LAYOUT.widgets;
  }
}

export function useDashboardWidgets(userId: string | null) {
  const [widgets, setWidgets] = useState<WidgetInstance[]>(() => carregar(userId));

  useEffect(() => {
    setWidgets(carregar(userId));
  }, [userId]);

  const persistir = useCallback(
    (next: WidgetInstance[]) => {
      const ordenado = ordenar(next);
      setWidgets(ordenado);
      if (userId) {
        try {
          localStorage.setItem(STORAGE_PREFIX + userId, JSON.stringify(ordenado));
        } catch {
          /* cota cheia: mantem em memoria */
        }
      }
    },
    [userId]
  );

  const addWidget = useCallback(
    (type: WidgetType) => {
      setWidgets((prev) => {
        if (prev.some((w) => w.type === type)) return prev;
        const config = WIDGET_CATALOG.find((w) => w.type === type);
        if (!config) return prev;
        const maxY = prev.reduce((m, w) => Math.max(m, w.position.y + w.size.rows), 0);
        const next = [
          ...prev,
          {
            id: `w-${type}-${Date.now()}`,
            widgetId: config.id,
            type,
            position: { x: 0, y: maxY },
            size: config.defaultSize,
          } satisfies WidgetInstance,
        ];
        if (userId) {
          try {
            localStorage.setItem(STORAGE_PREFIX + userId, JSON.stringify(ordenar(next)));
          } catch {
            /* ignore */
          }
        }
        return ordenar(next);
      });
    },
    [userId]
  );

  const removeWidget = useCallback(
    (id: string) => persistir(widgets.filter((w) => w.id !== id)),
    [persistir, widgets]
  );

  const resizeWidget = useCallback(
    (id: string, size: WidgetSize) =>
      persistir(widgets.map((w) => (w.id === id ? { ...w, size } : w))),
    [persistir, widgets]
  );

  const reorderWidgets = useCallback(
    (orderedIds: string[]) =>
      persistir(
        widgets.map((w) => {
          const idx = orderedIds.indexOf(w.id);
          return w && idx >= 0 ? { ...w, position: { x: idx % 4, y: Math.floor(idx / 4) } } : w;
        })
      ),
    [persistir, widgets]
  );

  const resetWidgets = useCallback(() => persistir(DEFAULT_LAYOUT.widgets), [persistir]);

  return { widgets, addWidget, removeWidget, resizeWidget, reorderWidgets, resetWidgets };
}
