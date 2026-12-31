/**
 * E077 — abrir a gravação arquivada a partir do selo de evidência.
 *
 * `resolve-media-url` devolve três desfechos para um `asset_id`: `ready` (URL
 * assinada temporária), `restore_in_progress` (o arquivo está no arquivo frio e a
 * recuperação já foi pedida) e `restore_initiated` (a recuperação acabou de ser
 * pedida, com previsão em horas). Antes deste hook nenhuma tela chamava a edge.
 *
 * A recuperação sempre pede a classe Bulk: `Expedited` custa mais e a ficha da
 * E077 proíbe disparar.
 */

import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type ResolveMediaUrlResult =
  | { status: 'ready'; url: string; tier?: string; expires_in?: number }
  | { status: 'restore_in_progress'; tier?: string; requested_at?: string | null }
  | { status: 'restore_initiated'; tier?: string; eta_hours?: number }
  | { status: 'error'; error: string };

const MENSAGEM: Record<string, string> = {
  asset_id_required: 'Arquivo sem identificador.',
  not_found: 'Arquivo não encontrado.',
  forbidden: 'Você não tem permissão para abrir este arquivo.',
  unauthorized: 'Sessão expirada. Entre de novo.',
  rate_limited: 'Muitos pedidos seguidos. Aguarde um instante.',
  method_not_allowed: 'Pedido inválido.',
};

function descreveErro(error: string): string {
  return MENSAGEM[error] ?? `Falha ao abrir o arquivo (${error}).`;
}

export function useResolveMediaUrl() {
  return useMutation<ResolveMediaUrlResult, Error, string>({
    mutationFn: async (assetId: string) => {
      const { data, error } = await supabase.functions.invoke('resolve-media-url', {
        body: { asset_id: assetId },
      });

      if (error) {
        // functions.invoke transforma respostas 4xx/5xx em erro; tentamos ler o
        // corpo para devolver a mensagem que o servidor mandou.
        const contexto = (error as { context?: Response }).context;
        if (contexto && typeof contexto.json === 'function') {
          try {
            const corpo = (await contexto.json()) as { error?: string };
            if (corpo?.error) {
              return { status: 'error', error: descreveErro(corpo.error) };
            }
          } catch {
            /* corpo não era JSON — cai na mensagem genérica abaixo */
          }
        }
        return { status: 'error', error: descreveErro('network') };
      }

      const corpo = (data ?? {}) as Record<string, unknown>;
      if (typeof corpo.error === 'string') {
        return { status: 'error', error: descreveErro(corpo.error) };
      }
      if (corpo.status === 'ready' && typeof corpo.url === 'string') {
        return {
          status: 'ready',
          url: corpo.url,
          tier: typeof corpo.tier === 'string' ? corpo.tier : undefined,
          expires_in: typeof corpo.expires_in === 'number' ? corpo.expires_in : undefined,
        };
      }
      if (corpo.status === 'restore_in_progress') {
        return {
          status: 'restore_in_progress',
          tier: typeof corpo.tier === 'string' ? corpo.tier : undefined,
          requested_at: typeof corpo.requested_at === 'string' ? corpo.requested_at : null,
        };
      }
      if (corpo.status === 'restore_initiated') {
        return {
          status: 'restore_initiated',
          tier: typeof corpo.tier === 'string' ? corpo.tier : undefined,
          eta_hours: typeof corpo.eta_hours === 'number' ? corpo.eta_hours : undefined,
        };
      }
      return { status: 'error', error: 'A resposta do servidor não trouxe o arquivo.' };
    },
  });
}
