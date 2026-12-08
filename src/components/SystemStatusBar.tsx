/**
 * N-244 — barra de status do sistema no rodape do app.
 *
 * Antes: a edge `health` respondia para Pingdom/UptimeRobot e nenhuma tela
 * mostrava isso. Quem opera o painel so percebia queda de banco quando alguma
 * pagina quebrava. Esta barra consulta `/functions/v1/health` a cada minuto,
 * mostra o nivel e permite reconsultar na hora.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  INTERVALO_CONSULTA_MS,
  exigeAtencao,
  type NivelDeSaude,
  type SaudeExibida,
} from '@/lib/systemStatus';
import { consultarSaude } from '@/lib/systemStatusFetch';
import { cn } from '@/lib/utils';

const COR_DO_NIVEL: Record<NivelDeSaude, string> = {
  ok: 'bg-success',
  degradado: 'bg-warning',
  parado: 'bg-destructive',
  'sem-sinal': 'bg-muted-foreground',
};

type Estado = SaudeExibida | { nivel: 'consultando'; rotulo: string; detalhe: string };

const CONSULTANDO: Estado = {
  nivel: 'consultando',
  rotulo: 'Verificando sistema',
  detalhe: 'aguardando resposta do health',
};

export function SystemStatusBar({ className }: { className?: string }) {
  const [estado, setEstado] = useState<Estado>(CONSULTANDO);
  const [consultando, setConsultando] = useState(false);
  const montado = useRef(true);

  const atualizar = useCallback(async () => {
    setConsultando(true);
    const resultado = await consultarSaude();
    if (!montado.current) return;
    setEstado(resultado);
    setConsultando(false);
  }, []);

  useEffect(() => {
    montado.current = true;
    void atualizar();
    const intervalo = setInterval(() => void atualizar(), INTERVALO_CONSULTA_MS);
    return () => {
      montado.current = false;
      clearInterval(intervalo);
    };
  }, [atualizar]);

  const nivel = estado.nivel;
  const cor = nivel === 'consultando' ? 'bg-muted-foreground animate-pulse' : COR_DO_NIVEL[nivel];
  const atencao = nivel !== 'consultando' && exigeAtencao(nivel);

  return (
    <div
      className={cn(
        'mb-4 flex h-9 flex-nowrap items-center gap-2 overflow-hidden rounded-md border px-3 text-xs',
        atencao ? 'border-warning/40 bg-warning/5' : 'border-border bg-muted/30',
        className
      )}
      role="status"
      aria-live="polite"
      aria-label="Status do sistema"
      title={estado.detalhe}
    >
      <span aria-hidden="true" className={cn('inline-block h-2 w-2 shrink-0 rounded-full', cor)} />
      <span className="shrink-0 font-medium">{estado.rotulo}</span>
      <span className="min-w-0 flex-1 truncate text-muted-foreground">{estado.detalhe}</span>
      <button
        type="button"
        onClick={() => void atualizar()}
        disabled={consultando}
        className="ml-auto inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        aria-label="Verificar o status do sistema agora"
      >
        <RefreshCw aria-hidden="true" className={cn('h-3 w-3', consultando && 'animate-spin')} />
        Verificar
      </button>
    </div>
  );
}
