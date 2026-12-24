/**
 * Montagem da comparacao entre periodos (N-101).
 *
 * Fica fora do componente porque o ESLint do repo proibe um arquivo `.tsx`
 * exportar componente e funcao auxiliar ao mesmo tempo
 * (`react-refresh/only-export-components`).
 */

import { AlertTriangle, Brain, Car } from 'lucide-react';
import type { Variacao } from '@/lib/analytics/periodComparison';
import { calcularVariacao } from '@/lib/analytics/periodComparison';
import type { ChartDataPoint } from '@/components/analytics/SimpleBarChart';

export interface ComparacaoPeriodo {
  label: string;
  atual: number;
  anterior: number;
  variacao: Variacao;
  icon: React.ElementType;
  cor: string;
}

const SERIES = [
  { key: 'alerts', label: 'Alertas', icon: AlertTriangle, cor: 'bg-destructive' },
  { key: 'analyses', label: 'Analises de IA', icon: Brain, cor: 'bg-primary' },
  { key: 'detections', label: 'Placas lidas', icon: Car, cor: 'bg-warning' },
] as const;

/**
 * Monta os totais do periodo atual e do anterior a partir das duas series
 * diarias. A serie anterior tem a mesma quantidade de dias da atual, entao os
 * totais sao comparaveis.
 */
export function montarComparacao(
  atual: ChartDataPoint[],
  anterior: ChartDataPoint[]
): ComparacaoPeriodo[] {
  const somar = (pontos: ChartDataPoint[], chave: keyof ChartDataPoint): number =>
    pontos.reduce((total, ponto) => total + (Number(ponto[chave]) || 0), 0);

  return SERIES.map((serie) => {
    const totalAtual = somar(atual, serie.key);
    const totalAnterior = somar(anterior, serie.key);
    return {
      label: serie.label,
      atual: totalAtual,
      anterior: totalAnterior,
      variacao: calcularVariacao(totalAtual, totalAnterior),
      icon: serie.icon,
      cor: serie.cor,
    };
  });
}
