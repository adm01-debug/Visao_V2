import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { WIDGET_CATALOG, type WidgetConfig, type WidgetType } from '@/types/widgets';
import { cn } from '@/lib/utils';

const CATEGORIA_POR_TIPO: Record<WidgetType, string> = {
  'stats-overview': 'Estatísticas',
  'cameras-grid': 'Câmeras',
  'alerts-list': 'Alertas',
  'activity-feed': 'Atividade',
  'quick-actions': 'Ações',
  'people-count': 'Pessoas',
  'system-health': 'Sistema',
  'alerts-chart': 'Gráficos',
  'camera-map': 'Mapas',
};

const CATEGORIAS = Array.from(new Set(WIDGET_CATALOG.map((w) => CATEGORIA_POR_TIPO[w.type])));

interface WidgetCatalogProps {
  onAddWidget: (widgetId: string) => void;
  activeWidgetIds: string[];
}

export function WidgetCatalog({ onAddWidget, activeWidgetIds }: WidgetCatalogProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [categoria, setCategoria] = React.useState<string | null>(null);

  const visiveis = React.useMemo(() => {
    const termo = query.trim().toLowerCase();
    return WIDGET_CATALOG.filter((widget) => {
      if (categoria && CATEGORIA_POR_TIPO[widget.type] !== categoria) return false;
      if (!termo) return true;
      return (
        widget.title.toLowerCase().includes(termo) ||
        widget.description.toLowerCase().includes(termo)
      );
    });
  }, [query, categoria]);

  const handleAdd = (widgetId: string) => {
    onAddWidget(widgetId);
    // Don't close - allow adding multiple
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Adicionar Widget
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[400px]">
        <SheetHeader>
          <SheetTitle>Catálogo de Widgets</SheetTitle>
          <SheetDescription>Arraste ou clique para adicionar widgets ao dashboard</SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar widget..."
              aria-label="Buscar widget"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <CategoriaPill
              label="Todos"
              ativa={categoria === null}
              onClick={() => setCategoria(null)}
            />
            {CATEGORIAS.map((nome) => (
              <CategoriaPill
                key={nome}
                label={nome}
                ativa={categoria === nome}
                onClick={() => setCategoria(nome)}
              />
            ))}
          </div>
        </div>

        <ScrollArea className="h-[calc(100vh-220px)] mt-4">
          <div className="grid gap-3 pr-4">
            <AnimatePresence>
              {visiveis.map((widget, index) => {
                const count = activeWidgetIds.filter((id) => id === widget.id).length;

                return (
                  <motion.div
                    key={widget.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <WidgetCatalogCard
                      widget={widget}
                      instanceCount={count}
                      onAdd={() => handleAdd(widget.id)}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {visiveis.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nenhum widget encontrado para "{query}"
              </p>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}

interface CategoriaPillProps {
  label: string;
  ativa: boolean;
  onClick: () => void;
}

function CategoriaPill({ label, ativa, onClick }: CategoriaPillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativa}
      className={cn(
        'rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
        ativa
          ? 'bg-primary text-primary-foreground'
          : 'bg-muted text-muted-foreground hover:bg-muted/80'
      )}
    >
      {label}
    </button>
  );
}

interface WidgetCatalogCardProps {
  widget: WidgetConfig;
  instanceCount: number;
  onAdd: () => void;
}

function WidgetCatalogCard({ widget, instanceCount, onAdd }: WidgetCatalogCardProps) {
  return (
    <div
      className={cn(
        'relative flex items-start gap-3 p-3 rounded-lg border',
        'bg-card hover:bg-accent/50 transition-colors cursor-pointer',
        'group'
      )}
      onClick={onAdd}
    >
      {/* Icon */}
      <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-xl">
        {widget.icon}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-medium text-sm">{widget.title}</h4>
          {instanceCount > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/20 text-primary">
              {instanceCount}x
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">{widget.description}</p>
        <div className="text-[10px] text-muted-foreground mt-1">
          Tamanho: {widget.defaultSize.cols}x{widget.defaultSize.rows}
        </div>
      </div>

      {/* Add button */}
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={(e) => {
          e.stopPropagation();
          onAdd();
        }}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
