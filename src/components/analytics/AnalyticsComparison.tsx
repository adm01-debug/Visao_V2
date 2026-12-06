/**
 * Comparacao entre periodos (N-101).
 *
 * Recriado a partir de `f9c5dd4f:src/components/AnalyticsComparison.tsx`, que
 * foi removido num commit de auditoria. O original comparava "hoje x ontem",
 * "semana x anterior" e "mes x anterior" por conta propria, com periodo que nao
 * batia com o seletor da pagina. Aqui o periodo vem pronto da pagina (a mesma
 * janela usada nos outros graficos) e os quatro numeros vem da mesma serie: o
 * grafico de comparacao e os cards nunca discordam entre si.
 */

import {
  TrendingUp,
  AlertTriangle,
  Brain,
  Car,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Variacao } from '@/lib/analytics/periodComparison';
import { calcularVariacao, rotuloVariacao } from '@/lib/analytics/periodComparison';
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
 * diarias. A serie anterior tem a mesma quantidade de dias da atual (uma
 * janela imediatamente antes), entao os totais sao comparaveis.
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

function IconeVariacao({ direcao }: { direcao: Variacao['direction'] }) {
  if (direcao === 'up') return <ArrowUpRight className="h-3.5 w-3.5" />;
  if (direcao === 'down') return <ArrowDownRight className="h-3.5 w-3.5" />;
  return <Minus className="h-3.5 w-3.5" />;
}

function SeloVariacao({ variacao }: { variacao: Variacao }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        'gap-1 font-medium tabular-nums',
        variacao.direction === 'up' && 'bg-destructive/10 text-destructive',
        variacao.direction === 'down' && 'bg-success/10 text-success',
        variacao.direction === 'stable' && 'bg-muted text-muted-foreground'
      )}
    >
      <IconeVariacao direcao={variacao.direction} />
      {rotuloVariacao(variacao)}
    </Badge>
  );
}

/**
 * Barras pareadas: cada par mostra o periodo atual (cor da serie) e o anterior
 * (mesma cor, translucida). Escala unica entre todos os pares para que a
 * comparacao visual seja honesta.
 */
export function ComparacaoBarras({ dados }: { dados: ComparacaoPeriodo[] }) {
  const maximo = Math.max(...dados.flatMap((d) => [d.atual, d.anterior]), 1);
  return (
    <div className="space-y-3">
      {dados.map((dado) => (
        <div key={dado.label} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{dado.label}</span>
            <span className="tabular-nums text-foreground">
              {dado.atual.toLocaleString('pt-BR')}{' '}
              <span className="text-muted-foreground">
                / {dado.anterior.toLocaleString('pt-BR')}
              </span>
            </span>
          </div>
          <div className="space-y-1">
            <div
              className={cn('h-2 rounded-sm', dado.cor)}
              style={{ width: `${(dado.atual / maximo) * 100}%` }}
              aria-label={`${dado.label} no periodo: ${dado.atual}`}
            />
            <div
              className={cn('h-2 rounded-sm opacity-30', dado.cor)}
              style={{ width: `${(dado.anterior / maximo) * 100}%` }}
              aria-label={`${dado.label} no periodo anterior: ${dado.anterior}`}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AnalyticsComparison({
  dados,
  rotuloAnterior,
  loading,
}: {
  dados: ComparacaoPeriodo[];
  rotuloAnterior: string;
  loading?: boolean;
}) {
  return (
    <Card className="border-border/40" style={{ boxShadow: 'var(--shadow-card)' }}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Comparacao com o periodo anterior
            </CardTitle>
            <CardDescription>{rotuloAnterior}</CardDescription>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-2 w-3 rounded-sm bg-primary" /> atual
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-3 rounded-sm bg-primary opacity-30" /> anterior
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="h-[168px] animate-pulse rounded-lg bg-muted/40" />
        ) : (
          <>
            <ComparacaoBarras dados={dados} />
            <div className="grid grid-cols-3 gap-2 border-t border-border/40 pt-3">
              {dados.map((dado) => {
                const Icon = dado.icon;
                return (
                  <div key={dado.label} className="text-center">
                    <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                      <Icon className="h-3.5 w-3.5" />
                      <span className="truncate">{dado.label}</span>
                    </div>
                    <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                      {dado.atual.toLocaleString('pt-BR')}
                    </p>
                    <div className="mt-1 flex justify-center">
                      <SeloVariacao variacao={dado.variacao} />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
