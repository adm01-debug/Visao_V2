/**
 * Estagio de warmup declarado (N-113).
 *
 * O modelo de deteccao facial e baixado e carregado antes do primeiro frame
 * util, nao na primeira deteccao: sem isso o primeiro evento de cada sessao
 * paga a rede + compilacao do TFJS. O estado e observavel para a UI distinguir
 * "modelo aquecendo" de "nada detectado" — sao coisas diferentes.
 *
 * Portado do conceito `Warmable`/`on_warmup` do `SecurityCameraProcessor`
 * (ver docs/analysis/vision-agents-teardown.md §1.2).
 */

export type WarmupStatus = 'idle' | 'warming' | 'ready' | 'error';

export interface WarmupSnapshot {
  status: WarmupStatus;
  /** Mensagem de erro do ultimo aquecimento, quando `status === 'error'`. */
  erro: string | null;
  /** Instante do aquecimento concluido com sucesso (ms epoch). */
  prontoEm: number | null;
}

/** Executa `carregar` uma unica vez e expoe o resultado como snapshot observavel. */
export async function aquecerModelo(carregar: () => Promise<void>): Promise<WarmupSnapshot> {
  try {
    await carregar();
    return { status: 'ready', erro: null, prontoEm: Date.now() };
  } catch (e) {
    return {
      status: 'error',
      erro: e instanceof Error ? e.message : 'Falha ao aquecer o modelo',
      prontoEm: null,
    };
  }
}

/** Rotulo humano do estado, para badge/card na UI. */
export function rotuloWarmup(status: WarmupStatus): string {
  switch (status) {
    case 'warming':
      return 'Aquecendo modelo';
    case 'ready':
      return 'Modelo pronto';
    case 'error':
      return 'Falha ao aquecer';
    default:
      return 'Modelo nao iniciado';
  }
}

/** Marca visual do estado (classes tailwind), usada por badge/card. */
export function classeWarmup(status: WarmupStatus): string {
  switch (status) {
    case 'warming':
      return 'bg-warning/15 text-warning border-warning/30';
    case 'ready':
      return 'bg-success/15 text-success border-success/30';
    case 'error':
      return 'bg-destructive/15 text-destructive border-destructive/30';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}
