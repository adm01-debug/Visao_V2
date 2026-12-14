/**
 * Onda 178-187 — ligação do canal de entrada à régua de episódios.
 *
 * `onvifAlarmIngest.ts` é puro e não toca a rede. Este hook faz só o que a
 * parte pura não pode: ler as entregas ONVIF, ler os esquemas, guardar a régua
 * entre recargas e enfileirar os comandos na fila durável.
 *
 * Duas decisões que evitam perda silenciosa:
 *
 * 1. **Sem esquema cadastrado nada é processado.** Avançar o watermark com zero
 *    esquemas descartaria para sempre os eventos que chegassem antes do
 *    cadastro; o operador criaria o esquema e nunca veria o alarme.
 * 2. **A régua só avança com o lote lido.** Se a leitura falhar, o watermark
 *    fica onde está e a próxima rodada reprocessa — os comandos são
 *    idempotentes no servidor, então reprocessar é seguro e não perder é
 *    melhor.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAlarmSchemes } from '@/hooks/useAlarmSchemes';
import {
  useAlarmRecurrenceQueue,
  type UseAlarmRecurrenceQueueResult,
} from '@/hooks/useAlarmRecurrenceQueue';
import {
  INGEST_STORAGE_KEY,
  ingestAlarmDeliveries,
  parseIngestState,
  serializeIngestState,
  type IngestDelivery,
  type IngestResult,
  type IngestScheme,
  type IngestState,
} from '@/lib/alarms/onvifAlarmIngest';
import type { RecurrenceSeverity } from '@/lib/alarms/alarmRecurrence';

/** Quantas entregas recentes entram na rodada. */
const DELIVERY_WINDOW = 200;

/** Cadência de varredura das entregas ONVIF. */
export const INGEST_POLL_MS = 15_000;

interface DeliveryRow {
  readonly id: string;
  readonly camera_id: string | null;
  readonly topic: string | null;
  readonly property_operation: string | null;
  readonly device_utc_time: string | null;
  readonly data: Record<string, unknown> | null;
  readonly received_at: string | null;
}

const toDelivery = (row: DeliveryRow): IngestDelivery | null => {
  const receivedAt = typeof row.received_at === 'string' ? Date.parse(row.received_at) : Number.NaN;
  if (!Number.isFinite(receivedAt)) return null;
  return {
    id: row.id,
    cameraId: row.camera_id,
    topic: row.topic,
    propertyOperation: row.property_operation,
    deviceUtcTime: row.device_utc_time,
    data: row.data && typeof row.data === 'object' ? row.data : null,
    receivedAt,
  };
};

const storageKeyFor = (organizationId: string): string => `${INGEST_STORAGE_KEY}.${organizationId}`;

const readStored = (organizationId: string): IngestState | null => {
  try {
    return parseIngestState(window.localStorage.getItem(storageKeyFor(organizationId)));
  } catch {
    return null;
  }
};

const writeStored = (organizationId: string, state: IngestState): void => {
  try {
    window.localStorage.setItem(
      storageKeyFor(organizationId),
      serializeIngestState(state, Date.now())
    );
  } catch {
    /* persistência indisponível é degradação, não erro fatal */
  }
};

export interface UseAlarmEpisodeIngestOptions {
  readonly organizationId: string | null;
  /** Severidade gravada na abertura quando o esquema não declara uma. */
  readonly severity?: RecurrenceSeverity;
  /** Desliga a drenagem automática da fila. */
  readonly autoDrain?: boolean;
}

export interface UseAlarmEpisodeIngestResult {
  readonly result: IngestResult | null;
  readonly schemeCount: number;
  readonly isLoading: boolean;
  readonly error: Error | null;
  /** Reprocessa o lote atual (botão "processar agora"). */
  readonly runNow: () => void;
  readonly refetch: () => void;
  readonly queue: UseAlarmRecurrenceQueueResult;
}

export function useAlarmEpisodeIngest({
  organizationId,
  severity,
  autoDrain = true,
}: UseAlarmEpisodeIngestOptions): UseAlarmEpisodeIngestResult {
  const schemesModel = useAlarmSchemes();

  const deliveriesQuery = useQuery({
    queryKey: ['alarms', 'onvif-deliveries', organizationId],
    queryFn: async (): Promise<IngestDelivery[]> => {
      const { data, error } = await supabase
        .from('onvif_event_deliveries')
        .select('id,camera_id,topic,property_operation,device_utc_time,data,received_at')
        .order('received_at', { ascending: false })
        .limit(DELIVERY_WINDOW);
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as unknown as DeliveryRow[];
      const deliveries: IngestDelivery[] = [];
      for (const row of rows) {
        const delivery = toDelivery(row);
        if (delivery) deliveries.push(delivery);
      }
      // A régua exige ordem crescente: um carimbo que retrocede é descartado.
      return deliveries.sort((a, b) => a.receivedAt - b.receivedAt);
    },
    enabled: organizationId !== null,
    refetchInterval: INGEST_POLL_MS,
  });

  const ingestSchemes = useMemo<IngestScheme[]>(
    () =>
      schemesModel.entries.map((entry) => ({
        id: entry.row.id,
        enabled: entry.row.enabled,
        eventType: entry.draft.eventType,
        sourceIds: entry.draft.sourceIds,
        missingSourceIds: entry.draft.missingSourceIds ?? [],
        schedule: entry.draft.schedule ?? null,
        health: entry.diagnosis.health,
      })),
    [schemesModel.entries]
  );

  const tzOffsetMinutes = useMemo(() => -new Date().getTimezoneOffset(), []);

  const queue = useAlarmRecurrenceQueue({ organizationId, autoDrain });

  const stateRef = useRef<IngestState | null>(null);
  const [result, setResult] = useState<IngestResult | null>(null);

  useEffect(() => {
    if (organizationId === null) {
      stateRef.current = null;
      setResult(null);
      return;
    }
    const stored = readStored(organizationId);
    // Primeira execução começa em "agora": repetir o histórico produziria
    // abertura e fechamento de episódios que ninguém observou ao vivo.
    stateRef.current = stored ?? { states: {}, ledgers: {}, watermark: Date.now() };
  }, [organizationId]);

  const enqueue = queue.enqueue;

  const runIngest = useCallback(() => {
    if (organizationId === null) return;
    const state = stateRef.current;
    if (state === null) return;
    // Sem esquema cadastrado não há o que admitir; avançar o watermark aqui
    // descartaria para sempre os eventos que chegam antes do cadastro.
    if (ingestSchemes.length === 0) {
      setResult(null);
      return;
    }
    const deliveries = deliveriesQuery.data;
    if (deliveries === undefined) return;

    const outcome = ingestAlarmDeliveries({
      deliveries,
      schemes: ingestSchemes,
      state,
      tzOffsetMinutes,
      severity,
    });

    stateRef.current = outcome.state;
    writeStored(organizationId, outcome.state);
    if (outcome.commands.length > 0) enqueue(outcome.commands);
    setResult(outcome);
  }, [deliveriesQuery.data, enqueue, ingestSchemes, organizationId, severity, tzOffsetMinutes]);

  useEffect(() => {
    runIngest();
  }, [runIngest, deliveriesQuery.dataUpdatedAt, schemesModel.entries.length]);

  const runNow = useCallback(() => {
    void deliveriesQuery.refetch();
  }, [deliveriesQuery]);

  const refetch = runNow;

  const error = (deliveriesQuery.error as Error | null) ?? schemesModel.error;

  return {
    result,
    schemeCount: ingestSchemes.length,
    isLoading: deliveriesQuery.isLoading || schemesModel.isLoading,
    error,
    runNow,
    refetch,
    queue,
  };
}
