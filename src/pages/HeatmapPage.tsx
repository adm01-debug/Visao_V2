/**
 * VISÃO - Página: Mapa de Calor - Design Premium
 *
 * O cabeçalho desta página duplicava, inerte, controles que o
 * HeatmapVisualization abaixo já implementa de verdade: um segundo seletor de
 * período (que não alimentava consulta nenhuma), um segundo botão de atualizar,
 * um botão "Exportar" sem handler e uma fileira de cards alimentada por uma
 * segunda instância de useHeatmap que nunca carregava dados. O export agora
 * vive no cabeçalho do próprio componente, junto dos dados que ele exporta.
 */

import { PageMeta } from '@/components/PageMeta';
import { PageContent } from '@/components/layout/MainLayout';
import { HeatmapVisualization } from '@/components/HeatmapVisualization';
import { Flame } from 'lucide-react';

export default function HeatmapPage() {
  return (
    <PageContent className="-m-4 md:-m-6" spacing={4}>
      <PageMeta title="Mapa de Calor" description="Visualize mapas de calor de movimentação" />

      {/* Premium Header */}
      <div className="border-b border-border/40 bg-card/80 backdrop-blur-sm">
        <div className="container py-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[hsl(var(--severity-high))]/10 border border-[hsl(var(--severity-high))]/20">
              <Flame className="w-6 h-6 text-[hsl(var(--severity-high))]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Mapa de Calor</h1>
              <p className="text-muted-foreground mt-0.5 text-sm">
                Visualize a intensidade de movimento por área
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container py-6 space-y-6">
        <HeatmapVisualization />
      </div>
    </PageContent>
  );
}
