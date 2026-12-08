/**
 * N-092 — selagem de exportação a partir do painel.
 *
 * Até aqui o registro probatório era somente leitura: a edge `evidence-seal`
 * tinha `verify` e `dossier` chamados pela tela, mas `seal` não tinha chamador
 * nenhum — as exportações existentes nasceram de script. Este hook lê a mídia
 * de custódia (`media_assets`) e entrega o pedido de selagem ao servidor.
 *
 * O cliente NÃO monta manifesto, hash raiz, autoria nem relógio: só descreve
 * arquivos e a janela pedida. Quem sela é o servidor, sob o JWT do operador.
 */

import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/lib/logger';
import type { EvidenceTransformation } from '@/lib/evidence/custodyManifest';
import {
  buildSealRequestBody,
  type MediaAssetCandidate,
  type SealRequestBody,
} from '@/lib/evidence/sealFromMediaAssets';

const CANDIDATE_LIMIT = 500;

export interface SealCandidatesResult {
  readonly assets: readonly MediaAssetCandidate[];
  readonly cameraId: string;
}

/** Lê os arquivos de custódia da câmera dentro da janela pedida. */
async function fetchCandidates(
  cameraId: string,
  fromUtc: string,
  toUtc: string
): Promise<SealCandidatesResult> {
  const { data, error } = await supabase
    .from('media_assets')
    .select(
      'id, type, bucket, object_key, size_bytes, checksum_sha256, captured_at, created_at, duration_seconds, metadata'
    )
    .eq('camera_id', cameraId)
    .not('captured_at', 'is', null)
    .gte('captured_at', fromUtc)
    .lt('captured_at', toUtc)
    .order('captured_at', { ascending: true })
    .limit(CANDIDATE_LIMIT);

  if (error) throw error;
  return { assets: (data ?? []) as MediaAssetCandidate[], cameraId };
}

export function useSealCandidates(
  cameraId: string | null,
  fromUtc: string | null,
  toUtc: string | null
) {
  return useQuery({
    queryKey: ['evidence-seal-candidates', cameraId, fromUtc, toUtc],
    queryFn: () => fetchCandidates(cameraId as string, fromUtc as string, toUtc as string),
    enabled: Boolean(cameraId && fromUtc && toUtc),
    staleTime: 15_000,
  });
}

export interface SealedExport {
  readonly id: string;
  readonly exportId: string;
  readonly verdict: 'admissible' | 'weakened' | 'broken';
  readonly coverageRatio: number;
  readonly gapCount: number;
  readonly rootHash: string;
  readonly sealedAt: string;
}

export interface SealOutcome {
  readonly ok: boolean;
  readonly message: string;
  readonly code: string | null;
  readonly sealed?: SealedExport;
}

interface SealResponseBody {
  id?: string;
  export_id?: string;
  verdict?: SealedExport['verdict'];
  coverage_ratio?: number;
  gap_count?: number;
  root_hash?: string;
  sealed_at?: string;
  error?: string;
  detail?: string;
}

async function readErrorCode(error: unknown): Promise<{ code: string | null; detail: string }> {
  const context = (error as { context?: unknown })?.context;
  if (context instanceof Response) {
    try {
      const body = (await context.clone().json()) as SealResponseBody;
      return {
        code: typeof body.error === 'string' ? body.error : null,
        detail: body.detail ?? body.error ?? `HTTP ${context.status}`,
      };
    } catch {
      return { code: null, detail: `HTTP ${context.status}` };
    }
  }
  return { code: null, detail: error instanceof Error ? error.message : 'falha de comunicação' };
}

/**
 * Tradução dos códigos de recusa da edge. O operador precisa saber o que
 * corrigir — "erro 400" não ensina ninguém a selar.
 */
export function sealErrorMessage(code: string | null, detail: string): string {
  switch (code) {
    case 'unauthenticated':
      return 'Sessão expirada: entre novamente para selar a exportação.';
    case 'missing_capability':
      return 'Sua conta não tem a permissão "recordings.export" necessária para selar.';
    case 'camera_not_found':
      return 'Câmera não encontrada entre as suas — recarregue a lista.';
    case 'invalid_camera_id':
      return 'Câmera inválida no pedido.';
    case 'invalid_window':
      return 'Janela inválida: o início precisa vir antes do fim.';
    case 'window_too_long':
      return 'A janela passa de 24 horas. Estreite o período.';
    case 'window_in_future':
      return 'A janela começa no futuro — confira o relógio do computador.';
    case 'empty_segments':
      return 'Nenhum arquivo com prova válida na janela: não há o que selar.';
    case 'too_many_segments':
      return 'Mais de 500 arquivos na janela. Estreite o período.';
    case 'invalid_segment':
      return 'Um dos arquivos não tem os dados de custódia exigidos (hash, tamanho ou carimbo).';
    case 'too_many_transformations':
      return 'Mais de 20 transformações declaradas.';
    case 'invalid_transformation':
      return 'Transformação inválida: informe tipo, detalhe e ferramenta.';
    case 'missing_pixels_altered':
      return 'Declare se os pixels foram alterados — o servidor não assume isso por você.';
    case 'client_supplied_server_field':
      return 'O pedido enviou campo que só o servidor pode afirmar (autoria, exportação ou relógio).';
    case 'malformed_body':
      return 'Pedido malformado. Recarregue a tela e tente de novo.';
    case 'seal_rejected_by_database':
      return 'O banco recusou o selo: o manifesto não confere com o recálculo da corrente.';
    case 'capability_lookup_failed':
      return 'Não foi possível conferir suas permissões agora. Tente novamente.';
    default:
      return `Não foi possível selar: ${detail}`;
  }
}

export interface SealRequestInput {
  readonly cameraId: string;
  readonly fromUtc: string;
  readonly toUtc: string;
  readonly segments: SealRequestBody['segments'];
  readonly transformations: readonly EvidenceTransformation[];
  readonly pixelsAltered: boolean;
}

interface UseEvidenceSealReturn {
  readonly seal: (input: SealRequestInput) => Promise<SealOutcome>;
  readonly isSealing: boolean;
}

export function useEvidenceSeal(): UseEvidenceSealReturn {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (input: SealRequestInput): Promise<SealOutcome> => {
      const body = buildSealRequestBody(input);
      try {
        const { data, error } = await supabase.functions.invoke('evidence-seal', { body });
        if (error) {
          const { code, detail } = await readErrorCode(error);
          logger.warn('Selagem recusada pela edge', { code, detail });
          return { ok: false, code, message: sealErrorMessage(code, detail) };
        }
        const response = (data ?? {}) as SealResponseBody;
        if (!response.id || !response.export_id || !response.verdict) {
          return {
            ok: false,
            code: null,
            message:
              'O servidor respondeu sem os dados do selo. Confira o registro antes de repetir.',
          };
        }
        return {
          ok: true,
          code: null,
          message: 'Exportação selada.',
          sealed: {
            id: response.id,
            exportId: response.export_id,
            verdict: response.verdict,
            coverageRatio: Number(response.coverage_ratio ?? 0),
            gapCount: Number(response.gap_count ?? 0),
            rootHash: response.root_hash ?? '',
            sealedAt: response.sealed_at ?? new Date().toISOString(),
          },
        };
      } catch (e) {
        logger.error('Falha ao selar exportação probatória', { error: String(e) });
        return {
          ok: false,
          code: null,
          message: e instanceof Error ? e.message : 'erro inesperado',
        };
      }
    },
    onSuccess: (outcome) => {
      if (!outcome.ok) return;
      void queryClient.invalidateQueries({ queryKey: ['evidence-exports'] });
      void queryClient.invalidateQueries({ queryKey: ['evidence-seal-candidates'] });
    },
  });

  const seal = useCallback((input: SealRequestInput) => mutation.mutateAsync(input), [mutation]);

  return { seal, isSealing: mutation.isPending };
}
