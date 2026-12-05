/**
 * Contagem de pessoas realmente detectada nas analises recentes.
 *
 * A coluna cameras.detected_people vinha de um seed antigo (6 cameras para cada
 * valor de uma lista fixa) e nenhuma edge a atualiza; usa-la mostrava numero
 * inventado. Aqui a contagem sai de analysis_history, que e alimentada de fato
 * por useAnalysisPersistence.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

const JANELA_MS = 24 * 60 * 60 * 1000;

type AnalysisRow = { result: unknown };

function extrairPessoas(result: unknown): number {
  if (!result || typeof result !== 'object') return 0;
  const r = result as Record<string, unknown>;

  if (typeof r.people_count === 'number') return Math.max(0, r.people_count);

  if (typeof r.objects === 'string' && typeof r.detections === 'number') {
    const objetos = r.objects.toLowerCase();
    if (objetos.includes('person') || objetos.includes('pessoa')) {
      return Math.max(0, r.detections);
    }
  }

  return 0;
}

export function usePeopleCountFromAnalyses() {
  const [totalPeople, setTotalPeople] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const carregar = async () => {
      setLoading(true);
      try {
        const desde = new Date(Date.now() - JANELA_MS).toISOString();
        const { data, error } = await supabase
          .from('analysis_history')
          .select('result')
          .gte('timestamp', desde)
          .limit(500);

        if (cancelled) return;
        if (error) throw error;

        const soma = ((data ?? []) as AnalysisRow[]).reduce(
          (acc, row) => acc + extrairPessoas(row.result),
          0
        );
        setTotalPeople(soma);
      } catch {
        if (!cancelled) setTotalPeople(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    carregar();
    return () => {
      cancelled = true;
    };
  }, []);

  return { totalPeople, loading };
}
