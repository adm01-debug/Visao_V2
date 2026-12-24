/**
 * Atualizacao em tempo real das contagens do Analytics (N-102).
 *
 * Recriado a partir de `af9c5dd4f:src/components/RealTimeStats.tsx`, removido
 * num commit de auditoria. O original tinha canal de nome fixo (quebra em
 * StrictMode), assumia `alerts`/`recognition_logs`/`plate_detections` como as
 * unicas fontes e inflava o contador localmente a cada INSERT. Aqui os eventos
 * so sinalizam "algo mudou"; a pagina recarrega os numeros agregados, entao o
 * que aparece na tela e sempre o mesmo que o banco tem.
 */

import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

/** Nome unico por montagem: StrictMode remonta no mesmo ms e reusaria o canal. */
let channelSeq = 0;

/**
 * Tabelas observadas. `analysis_history` e `plate_detections` alimentam a
 * serie diaria e `alerts` alimenta KPIs, tipo e comparacao.
 */
const TABELAS_OBSERVADAS = ['alerts', 'analysis_history', 'plate_detections'] as const;

export interface EstadoRealtimeAnalytics {
  /** Instante da ultima atualizacao aplicada. */
  atualizadoEm: Date | null;
  /** `true` enquanto o canal nao esta inscrito. */
  desconectado: boolean;
}

/**
 * Chama `onChange` (agrupando rajadas num unico recarregamento a cada
 * `debounceMs`) quando qualquer tabela observada muda.
 */
export function useAnalyticsRealtime(
  onChange: () => void,
  { debounceMs = 1500 }: { debounceMs?: number } = {}
): EstadoRealtimeAnalytics {
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null);
  const [desconectado, setDesconectado] = useState(true);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const timer = { atual: null as ReturnType<typeof setTimeout> | null };

    const canal = supabase.channel(`analytics-realtime-${++channelSeq}`);
    TABELAS_OBSERVADAS.forEach((table) => {
      canal.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        if (timer.atual) return;
        timer.atual = setTimeout(() => {
          timer.atual = null;
          onChangeRef.current();
          setAtualizadoEm(new Date());
        }, debounceMs);
      });
    });

    canal.subscribe((status) => {
      setDesconectado(status !== 'SUBSCRIBED');
    });

    return () => {
      if (timer.atual) clearTimeout(timer.atual);
      supabase.removeChannel(canal);
    };
  }, [debounceMs]);

  return { atualizadoEm, desconectado };
}
