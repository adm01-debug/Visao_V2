/**
 * Comparacao entre periodos do Analytics (N-101).
 *
 * Regras puras, sem I/O: a pagina monta a serie e delega aqui a aritmetica,
 * que e reaproveitada pela tabela de comparacao e pelos KPIs.
 */

/** Intervalo fechado no inicio e no fim. */
export interface Intervalo {
  start: Date;
  end: Date;
}

export type Direcao = 'up' | 'down' | 'stable';

export interface Variacao {
  /** Variacao percentual; `null` quando o periodo anterior nao tem base (0). */
  percent: number | null;
  direction: Direcao;
  /** Diferenca absoluta (`atual - anterior`). */
  delta: number;
}

/** Numero de dias cobertos pelo intervalo. */
export function diasDoIntervalo(inicio: Date, fim: Date): number {
  return Math.max(1, Math.ceil((fim.getTime() - inicio.getTime()) / 86400000));
}

/**
 * Periodo imediatamente anterior, com a mesma duracao do periodo atual. O fim
 * do anterior e o inicio do atual menos 1 ms, para nao contar o mesmo instante
 * nas duas janelas.
 */
export function periodoAnterior(inicio: Date, fim: Date): Intervalo {
  const duracao = diasDoIntervalo(inicio, fim) * 86400000;
  return {
    start: new Date(inicio.getTime() - duracao),
    end: new Date(inicio.getTime() - 1),
  };
}

/**
 * Variacao entre os dois periodos. Sem base no periodo anterior, `percent` e
 * `null` - nao existe "infinito por cento" para mostrar.
 */
export function calcularVariacao(atual: number, anterior: number): Variacao {
  const delta = atual - anterior;
  const direction: Direcao = delta > 0 ? 'up' : delta < 0 ? 'down' : 'stable';
  if (!anterior) return { percent: null, direction, delta };
  return { percent: (delta / anterior) * 100, direction, delta };
}

/** Texto do selo: `+12,5%`, `-3,0%`, `0%` ou `novo` quando nao ha base. */
export function rotuloVariacao(variacao: Variacao): string {
  if (variacao.percent === null) {
    return variacao.delta === 0 ? '0%' : 'novo';
  }
  const abs = Math.abs(variacao.percent).toFixed(1).replace('.', ',');
  if (variacao.percent > 0) return `+${abs}%`;
  if (variacao.percent < 0) return `-${abs}%`;
  return '0%';
}
