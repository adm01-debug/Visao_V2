/**
 * VISÃO - Painel de widgets
 *
 * Monta o `WidgetRenderer` sobre as instâncias de `useDashboardWidgets` e
 * liga o "Adicionar widget" ao catálogo. Sem este componente o catálogo, o
 * renderizador e os 9 widgets de `src/components/widgets/` ficavam mortos:
 * nenhuma tela os importava.
 */
import { DndContext, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { WidgetCatalog } from '@/components/widgets/WidgetCatalog';
import { WidgetRenderer } from '@/components/widgets/WidgetRenderer';
import { WidgetGrid } from '@/components/widgets/WidgetGrid';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';
import { useDashboardWidgets } from '@/hooks/useDashboardWidgets';
import { useAuth } from '@/contexts/AuthContext';
import type { WidgetType } from '@/types/widgets';

export function WidgetBoard() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { widgets, addWidget, removeWidget, resizeWidget, reorderWidgets, resetWidgets } =
    useDashboardWidgets(userId);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = widgets.map((w) => w.id);
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    const next = [...ids];
    next.splice(to, 0, ...next.splice(from, 1));
    reorderWidgets(next);
  };

  return (
    <section aria-label="Painel de widgets" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Painel personalizado</h2>
        <div className="flex items-center gap-2">
          <WidgetCatalog
            onAddWidget={(id) => addWidget(id as WidgetType)}
            activeWidgetIds={widgets.map((w) => w.widgetId)}
          />
          <Button variant="ghost" size="sm" onClick={resetWidgets}>
            <RotateCcw className="h-3.5 w-3.5 mr-2" />
            Restaurar
          </Button>
        </div>
      </div>
      <DndContext onDragEnd={handleDragEnd}>
        <SortableContext items={widgets.map((w) => w.id)} strategy={rectSortingStrategy}>
          <WidgetGrid columns={4}>
            {widgets.map((widget) => (
              <WidgetRenderer
                key={widget.id}
                widget={widget}
                isEditing={true}
                onRemove={removeWidget}
                onResize={(id, size) => resizeWidget(id, size)}
              />
            ))}
          </WidgetGrid>
        </SortableContext>
      </DndContext>
    </section>
  );
}
