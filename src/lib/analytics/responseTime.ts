/**
 * KPI "Tempo de Resposta" — N-100 da auditoria.
 *
 * `docs/ANALYTICS_GUIDE.md:16` promete o KPI com a fórmula
 * `sum(tempo_resposta) / count`, e `grep responseTime|acknowledged_at` na
 * camada de analytics dava **0**. O dado existe: `public.event_alerts` tem
 * `triggered_at`, `acknowledged_at` e `acknowledged_by`.
 *
 * Três cuidados que a fórmula do doc não tem, e que num painel de segurança
 * mudam o número:
 *
 *   1. **Alerta não reconhecido não entra como zero.** Dividir pelo total faria
 *      "ninguém respondeu" virar "respondemos rápido". Ele fica fora da média e
 *      é contado em `pendentes`.
 *   2. **`acknowledged_at` antes de `triggered_at` é descartado.** Acontece com
 *      desvio de relógio entre quem gera e quem reconhece; entrar negativo
 *      puxaria a média para baixo e mentiria a favor da operação.
 *   3. **Mediana junto da média.** Um alerta reconhecido no dia seguinte
 *      distorce a média de um turno inteiro; a mediana mostra o caso típico.
 */

export interface LinhaDeAlerta {
  triggered_at?: string | null;
  acknowledged_at?: string | null;
}

export interface TempoDeResposta {
  /** Média em minutos, ou `null` quando nada foi reconhecido. */
  mediaMinutos: number | null;
  /** Mediana em minutos, ou `null`. */
  medianaMinutos: number | null;
  /** Alertas que entraram na conta. */
  reconhecidos: number;
  /** Alertas do período sem reconhecimento. */
  pendentes: number;
  /** Linhas descartadas por data inválida ou invertida. */
  descartados: number;
}

function minutosEntre(inicio: string, fim: string): number | null {
  const t0 = Date.parse(inicio);
  const t1 = Date.parse(fim);
  if (!Number.isFinite(t0) || !Number.isFinite(t1)) return null;
  const delta = t1 - t0;
  if (delta < 0) return null;
  return delta / 60000;
}

function mediana(valores: number[]): number {
  const ordenado = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenado.length / 2);
  if (ordenado.length % 2 === 1) return ordenado[meio]!;
  return (ordenado[meio - 1]! + ordenado[meio]!) / 2;
}

/** Arredonda para uma casa — minuto com 14 decimais não informa nada. */
function umaCasa(n: number): number {
  return Math.round(n * 10) / 10;
}

export function tempoDeResposta(linhas: readonly LinhaDeAlerta[]): TempoDeResposta {
  const minutos: number[] = [];
  let pendentes = 0;
  let descartados = 0;

  for (const l of linhas) {
    if (!l.triggered_at) {
      descartados += 1;
      continue;
    }
    if (!l.acknowledged_at) {
      pendentes += 1;
      continue;
    }
    const m = minutosEntre(l.triggered_at, l.acknowledged_at);
    if (m === null) {
      descartados += 1;
      continue;
    }
    minutos.push(m);
  }

  if (minutos.length === 0) {
    return {
      mediaMinutos: null,
      medianaMinutos: null,
      reconhecidos: 0,
      pendentes,
      descartados,
    };
  }

  const soma = minutos.reduce((s, m) => s + m, 0);
  return {
    mediaMinutos: umaCasa(soma / minutos.length),
    medianaMinutos: umaCasa(mediana(minutos)),
    reconhecidos: minutos.length,
    pendentes,
    descartados,
  };
}

/** Rótulo curto para o KPI: "4,2 min", "1 h 10 min" ou travessão. */
export function rotuloDeTempo(minutos: number | null): string {
  if (minutos === null) return '—';
  if (minutos < 1) return `${Math.round(minutos * 60)} s`;
  if (minutos < 60) return `${umaCasa(minutos).toLocaleString('pt-BR')} min`;
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}
