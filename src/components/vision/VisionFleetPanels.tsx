/**
 * Onda 216 — Os três cartões de visão vivos numa só montagem.
 *
 * `VisionPipelineFleetCard` (Onda 210) e `VisionMetricsAuditCard` (Onda 212)
 * existiam com testes e nunca apareciam em tela: recebiam entrada vazia e a
 * operação não tinha como ver nenhum pipeline. Este componente é o ponto único
 * de montagem — cada cartão é memorizado sobre o que ele de fato lê, para que
 * um ciclo não repinte a árvore inteira.
 *
 * DECISÕES
 *  P1 — `memo` por dependência real: frota depende de `inputs`, auditoria
 *       depende do livro, prontidão depende de `inputs`. Nenhum cartão relê.
 *  P2 — O relógio é o único estado próprio, e ele para quando a página esconde
 *       a aba: nada de render de um em um segundo em tela que ninguém vê.
 *  P3 — Vazio é dito com honestidade: "nenhum pipeline" quando não há câmera,
 *       nunca um cartão escondido que finge saúde.
 */

import { memo, useEffect, useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { summarizeFleet, type CameraPipelineInput } from '@/lib/vision/pipelineFleet';
import type { MetricsLedger } from '@/lib/vision/pipelineMetrics';
import { VisionPipelineFleetCard } from './VisionPipelineFleetCard';
import { VisionMetricsAuditCard } from './VisionMetricsAuditCard';

const Frota = memo(VisionPipelineFleetCard);
const Auditoria = memo(VisionMetricsAuditCard);

/** P2 — rótulo do último ciclo, em segundos. Congela com a aba escondida. */
function useIdadeDoCiclo(ultimaTroca: number | null): string {
  const [, forcar] = useState(0);

  useEffect(() => {
    if (ultimaTroca === null) return undefined;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') forcar((n) => n + 1);
    }, 1_000);
    return () => window.clearInterval(id);
  }, [ultimaTroca]);

  if (ultimaTroca === null) return 'aguardando primeiro ciclo';
  const segundos = Math.max(0, Math.round((Date.now() - ultimaTroca) / 1000));
  return segundos <= 1 ? 'agora' : `há ${segundos} s`;
}

export interface VisionFleetPanelsProps {
  readonly inputs: readonly CameraPipelineInput[];
  readonly ledger: MetricsLedger;
  /** Instante do último ciclo concluído, em epoch ms. */
  readonly ultimoCicloMs: number | null;
  readonly className?: string;
}

export function VisionFleetPanels({
  inputs,
  ledger,
  ultimoCicloMs,
  className,
}: VisionFleetPanelsProps) {
  const idade = useIdadeDoCiclo(ultimoCicloMs);
  const cartoes = useMemo(() => summarizeFleet(inputs).total, [inputs]);

  return (
    <section className={cn('space-y-3', className)} aria-label="Pipelines de visão ao vivo">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="text-md flex items-center gap-2 font-semibold">
          <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
          Visão ao vivo
        </h2>
        <Badge variant="outline" className="text-xs font-normal">
          {cartoes === 0 ? 'nenhuma câmera observada' : `${cartoes} câmera(s)`}
        </Badge>
        <span className="text-xs text-muted-foreground">último ciclo {idade}</span>
      </header>

      <div className="grid gap-3 lg:grid-cols-2">
        <Frota inputs={inputs} />
        <Auditoria ledger={ledger} />
      </div>
    </section>
  );
}
