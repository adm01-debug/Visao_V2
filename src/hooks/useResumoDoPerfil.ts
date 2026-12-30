import { useQuery } from '@tanstack/react-query';
import { startOfDay } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';

export interface ResumoDoPerfil {
  cameras: number;
  alertasHoje: number;
  /** Detecções que a pessoa revisou e confirmou, em %. `null` enquanto não revisou nenhuma. */
  deteccoesConfirmadas: number | null;
}

/** Só acertos e alarmes falsos entram: "não tenho certeza" não diz se a detecção valeu. */
export function percentualConfirmado(confirmadas: number, falsas: number): number | null {
  const revisadas = confirmadas + falsas;
  return revisadas === 0 ? null : Math.round((confirmadas / revisadas) * 100);
}

function quantas({ count, error }: { count: number | null; error: Error | null }): number {
  // Falha de leitura não pode virar zero calado: a tela mostra que não carregou.
  if (error) throw error;
  if (count === null) throw new Error('contagem ausente');
  return count;
}

const CONTAR = { count: 'exact', head: true } as const;

async function buscarResumo(userId: string): Promise<ResumoDoPerfil> {
  const revisoes = (veredito: 'true_positive' | 'false_positive') =>
    supabase
      .from('detection_reviews')
      .select('id', CONTAR)
      .eq('user_id', userId)
      .eq('verdict', veredito);

  const [cameras, alertas, confirmadas, falsas] = await Promise.all([
    supabase.from('cameras').select('id', CONTAR).eq('user_id', userId),
    supabase
      .from('alerts')
      .select('id', CONTAR)
      .eq('user_id', userId)
      .eq('is_test', false)
      .gte('timestamp', startOfDay(new Date()).toISOString()),
    revisoes('true_positive'),
    revisoes('false_positive'),
  ]);

  return {
    cameras: quantas(cameras),
    alertasHoje: quantas(alertas),
    deteccoesConfirmadas: percentualConfirmado(quantas(confirmadas), quantas(falsas)),
  };
}

/** Números de Meu Perfil, contados no banco e só da própria pessoa. */
export function useResumoDoPerfil(userId: string | undefined) {
  return useQuery({
    queryKey: ['resumo-do-perfil', userId ?? null],
    queryFn: () => buscarResumo(userId!),
    enabled: Boolean(userId),
  });
}
