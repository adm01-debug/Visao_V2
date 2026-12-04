/**
 * Métricas do mapa de fluxo de colaboradores — o que o banco permite dizer.
 *
 * A página derivava `currentPeople`, `avgDwell`, `count` e `avgTransitTime` de
 * um hash FNV-1a do id da zona (`CollaboratorFlowMapPage.tsx:75-131`, antes
 * desta mudança) e levantava gargalos ("Superlotação", "Ocupação alta") em cima
 * desses números. O comentário dizia que o hash "substitui Math.random() para
 * manter pureza do render" — e manter pureza era verdade, mas o número
 * continuava inventado: trocar a janela de 1h para 6h mudava a ocupação de
 * todas as zonas sem nenhum evento novo ter acontecido.
 *
 * O que É derivável de `public.zone_events`:
 *   - ocupação por zona = `enter` menos `exit` na janela. `useZoneDetection.ts`
 *     emite os dois (`:205` para a saída) e `useZoneEventCreator.ts:69` grava
 *     `event_type`.
 *
 * O que NÃO é derivável hoje, e por isso vale `null`:
 *   - `capacity`: a tabela `public.zones` não tem coluna de capacidade
 *     (11 colunas: camera_id, color, created_at, id, is_active, name, points,
 *     type, updated_at, user_id). Sem ela não há como dizer "superlotação".
 *   - `avgDwell`: `useZoneDetection` mede o tempo de permanência e passa como
 *     `value` para `createEvent`, mas `useZoneEventCreator.ts:66-73` NÃO grava
 *     esse campo — e `zone_events` não tem coluna `value`. O número existe em
 *     memória e morre ali.
 *   - fluxo entre zonas: exigiria seguir a MESMA pessoa de uma zona para outra.
 *     `detected_objects` guarda id de rastreio do frame
 *     (`useZoneEventCreator.ts:70-74`) ou rótulo de detecção
 *     (`process-frame/index.ts:292`), nenhum dos dois é identidade de pessoa.
 */

/** `event_type` que conta como entrada na zona. */
export const TIPOS_DE_ENTRADA = ['enter', 'count_in', 'zone_entry'] as const;

/** `event_type` que conta como saída da zona. */
export const TIPOS_DE_SAIDA = ['exit', 'count_out', 'zone_exit'] as const;

export interface EventoDeZona {
  zone_id?: string | null;
  event_type?: string | null;
}

export interface ZonaDeEntrada {
  id: string;
  name: string;
  type?: string | null;
  color?: string | null;
}

export interface MetricaDeZona {
  id: string;
  name: string;
  type: string;
  color: string;
  /** `null` = nenhum evento de entrada/saída na janela; não é "zero pessoas". */
  currentPeople: number | null;
  /** `null` sempre: `public.zones` não tem coluna de capacidade. */
  capacity: number | null;
  /** `null` sempre: a permanência medida não é persistida. */
  avgDwell: number | null;
  /** Quantos eventos de entrada/saída sustentam o número. */
  eventosConsiderados: number;
}

const COR_PADRAO_DE_ZONA = 'hsl(var(--primary))';

function ehEntrada(tipo: string): boolean {
  return (TIPOS_DE_ENTRADA as readonly string[]).includes(tipo);
}

function ehSaida(tipo: string): boolean {
  return (TIPOS_DE_SAIDA as readonly string[]).includes(tipo);
}

/**
 * Ocupação por zona a partir dos eventos da janela.
 *
 * `null` quando a zona não tem nenhum evento de entrada/saída: silêncio de
 * sensor não é "zona vazia". O saldo nunca fica negativo — a janela pode conter
 * a saída de alguém que entrou antes dela.
 */
export function ocupacaoPorZona(
  zonas: readonly ZonaDeEntrada[],
  eventos: readonly EventoDeZona[]
): Map<string, { pessoas: number | null; eventos: number }> {
  const saldo = new Map<string, { entradas: number; saidas: number }>();
  for (const z of zonas) saldo.set(z.id, { entradas: 0, saidas: 0 });

  for (const e of eventos) {
    const zoneId = e.zone_id;
    const tipo = e.event_type;
    if (!zoneId || !tipo) continue;
    const atual = saldo.get(zoneId);
    if (!atual) continue;
    if (ehEntrada(tipo)) atual.entradas += 1;
    else if (ehSaida(tipo)) atual.saidas += 1;
  }

  const resultado = new Map<string, { pessoas: number | null; eventos: number }>();
  for (const [zoneId, { entradas, saidas }] of saldo) {
    const total = entradas + saidas;
    resultado.set(zoneId, {
      pessoas: total === 0 ? null : Math.max(0, entradas - saidas),
      eventos: total,
    });
  }
  return resultado;
}

/** Métricas por zona, com `null` no que não tem fonte. */
export function metricasDeZona(
  zonas: readonly ZonaDeEntrada[],
  eventos: readonly EventoDeZona[]
): MetricaDeZona[] {
  const ocupacao = ocupacaoPorZona(zonas, eventos);
  return zonas.map((z) => {
    const o = ocupacao.get(z.id) ?? { pessoas: null, eventos: 0 };
    return {
      id: z.id,
      name: z.name,
      type: z.type ?? 'custom',
      color: z.color || COR_PADRAO_DE_ZONA,
      currentPeople: o.pessoas,
      capacity: null,
      avgDwell: null,
      eventosConsiderados: o.eventos,
    };
  });
}

/** Soma das ocupações conhecidas; `null` se nenhuma zona tem evento. */
export function totalDePessoas(metricas: readonly MetricaDeZona[]): number | null {
  const conhecidas = metricas.filter(
    (m): m is MetricaDeZona & { currentPeople: number } => m.currentPeople !== null
  );
  if (conhecidas.length === 0) return null;
  return conhecidas.reduce((s, m) => s + m.currentPeople, 0);
}
