/**
 * N-092 — a porta que faltava: montar o pedido de selagem a partir da mídia real.
 *
 * A edge `evidence-seal` (Onda 158) sela, mas ninguém no app a chamava com
 * `action: "seal"` — o registro probatório só existia porque um script criou as
 * 25 linhas de `evidence_exports` em 2026-08-09. Este módulo é a ponte entre a
 * tabela de custódia de mídia (`media_assets`: bucket, object_key, size_bytes,
 * checksum_sha256, captured_at, created_at) e o contrato `EvidenceSegment[]`.
 *
 * Três decisões que importam:
 *
 *  D1 — **O que não tem prova não entra.** Asset sem `checksum_sha256` ou com
 *  hash fora do formato (64 hex minúsculo) é DESCARTADO e reportado, nunca
 *  preenchido com hash vazio ou inventado. `assessCustody` transformaria hash
 *  vazio em `unhashed_segment` e rebaixaria o veredito — mas o registro ficaria
 *  com um segmento que não é o arquivo entregue. Melhor selar menos e dizer
 *  quantos ficaram fora, com o motivo.
 *
 *  D2 — **Desvio de relógio não é afirmado sem fonte.** `clockOffsetMs` só vem de
 *  `metadata.clock_offset_ms` (declarado por quem ingeriu o arquivo). Sem essa
 *  declaração assumimos 0 e contamos quantos segmentos entraram assim, para a
 *  tela poder avisar. Zero aqui significa "não foi observado desvio", não
 *  "relógios sincronizados".
 *
 *  D3 — **Nada de truncar calado.** O teto do servidor é 500 segmentos; o
 *  excedente é cortado na ordem cronológica e devolvido em `ignoredForLimit`
 *  para a tela mostrar exatamente quantos arquivos ficaram de fora e sugerir
 *  estreitar a janela.
 *
 * Módulo puro: sem rede, sem relógio próprio, sem I/O.
 */

import type { EvidenceSegment, EvidenceTransformation } from './custodyManifest';

/** Teto de segmentos — espelha `MAX_SEGMENTS` de `_shared/evidenceSealRequest.ts`. */
export const SEAL_MAX_SEGMENTS = 500;

/** Teto da janela pedida — espelha `MAX_WINDOW_MS` de `_shared/evidenceSealRequest.ts`. */
export const SEAL_MAX_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Tolerância de relógio do cliente adiantado — espelha `FUTURE_TOLERANCE_MS`. */
export const SEAL_FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

const HEX64_RE = /^[0-9a-f]{64}$/;

/** Linha mínima de `media_assets` usada para montar um segmento. */
export interface MediaAssetCandidate {
  readonly id: string;
  readonly type?: string | null;
  readonly bucket: string;
  readonly object_key: string;
  readonly size_bytes: number | string | null;
  readonly checksum_sha256: string | null;
  readonly captured_at: string | null;
  readonly created_at: string;
  readonly duration_seconds: number | string | null;
  readonly metadata?: Record<string, unknown> | null;
}

/** Por que um arquivo não pôde virar peça de prova. */
export type SealSkipReason =
  | 'sem_checksum'
  | 'checksum_invalido'
  | 'sem_tamanho'
  | 'sem_captura'
  | 'captura_invalida'
  | 'duracao_invalida'
  | 'sem_recebimento';

export interface SealSkippedAsset {
  readonly id: string;
  readonly objectKey: string;
  readonly reason: SealSkipReason;
}

export interface SealDraft {
  readonly segments: readonly EvidenceSegment[];
  readonly skipped: readonly SealSkippedAsset[];
  /** Segmentos válidos que ficaram fora por causa do teto de 500. */
  readonly ignoredForLimit: number;
  readonly totalBytes: number;
  /** Segmentos admitidos sem desvio de relógio declarado (assumiram 0 ms). */
  readonly assumedClockOffset: number;
  readonly windowStartUtc: string | null;
  readonly windowEndUtc: string | null;
}

function parseInstant(value: unknown): number | null {
  if (typeof value !== 'string' || value.trim() === '') return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** ISO-8601 UTC com milissegundos — a canonicalização do manifesto exige isso. */
function isoUtc(ms: number): string {
  return new Date(ms).toISOString();
}

function declaredClockOffset(metadata: Record<string, unknown> | null | undefined): number | null {
  if (!metadata) return null;
  const raw = metadata.clock_offset_ms ?? metadata.clockOffsetMs;
  const parsed = toNumber(raw);
  return parsed === null ? null : Math.round(parsed);
}

interface CandidateSegment {
  readonly segment: EvidenceSegment;
  readonly assumedOffset: boolean;
  readonly startMs: number;
}

/**
 * Converte as linhas de `media_assets` em segmentos de custódia.
 *
 * A ordem é cronológica pelo carimbo do equipamento (`captured_at`), que é o que
 * o manifesto encadeia; `index` é a posição resultante, nunca a ordem de chegada
 * da consulta.
 */
export function buildSealSegments(
  assets: readonly MediaAssetCandidate[],
  limit = SEAL_MAX_SEGMENTS
): SealDraft {
  const skipped: SealSkippedAsset[] = [];
  const candidates: CandidateSegment[] = [];
  const keep = (id: string, objectKey: string, reason: SealSkipReason) =>
    skipped.push({ id, objectKey, reason });

  for (const asset of assets) {
    const objectKey = asset.object_key ?? '';
    const storagePath = asset.bucket
      ? `${asset.bucket}/${objectKey}`
      : objectKey || `asset/${asset.id}`;

    const checksum =
      typeof asset.checksum_sha256 === 'string' ? asset.checksum_sha256.trim().toLowerCase() : '';
    if (!checksum) {
      keep(asset.id, objectKey, 'sem_checksum');
      continue;
    }
    if (!HEX64_RE.test(checksum)) {
      keep(asset.id, objectKey, 'checksum_invalido');
      continue;
    }

    const byteSize = toNumber(asset.size_bytes);
    if (byteSize === null || byteSize <= 0) {
      keep(asset.id, objectKey, 'sem_tamanho');
      continue;
    }

    if (typeof asset.captured_at !== 'string' || asset.captured_at.trim() === '') {
      keep(asset.id, objectKey, 'sem_captura');
      continue;
    }
    const startMs = parseInstant(asset.captured_at);
    if (startMs === null) {
      keep(asset.id, objectKey, 'captura_invalida');
      continue;
    }

    const receivedMs = parseInstant(asset.created_at);
    if (receivedMs === null) {
      keep(asset.id, objectKey, 'sem_recebimento');
      continue;
    }

    const durationSeconds = toNumber(asset.duration_seconds);
    if (durationSeconds !== null && durationSeconds < 0) {
      keep(asset.id, objectKey, 'duracao_invalida');
      continue;
    }
    const endMs =
      durationSeconds && durationSeconds > 0
        ? startMs + Math.round(durationSeconds * 1000)
        : startMs;

    const offset = declaredClockOffset(asset.metadata ?? null);

    candidates.push({
      startMs,
      assumedOffset: offset === null,
      segment: {
        index: 0,
        storagePath,
        byteSize: Math.round(byteSize),
        sha256: checksum,
        deviceStartUtc: isoUtc(startMs),
        deviceEndUtc: isoUtc(endMs),
        receivedAtUtc: isoUtc(receivedMs),
        clockOffsetMs: offset ?? 0,
      },
    });
  }

  candidates.sort((a, b) => {
    if (a.startMs !== b.startMs) return a.startMs - b.startMs;
    return a.segment.sha256.localeCompare(b.segment.sha256);
  });

  const admitted = candidates.slice(0, Math.max(0, limit));
  const segments = admitted.map((candidate, position) => ({
    ...candidate.segment,
    index: position,
  }));

  const first: EvidenceSegment | undefined = segments.length > 0 ? segments[0] : undefined;
  const last: EvidenceSegment | undefined =
    segments.length > 0 ? segments[segments.length - 1] : undefined;

  return {
    segments,
    skipped,
    ignoredForLimit: Math.max(0, candidates.length - admitted.length),
    totalBytes: segments.reduce((sum, segment) => sum + segment.byteSize, 0),
    assumedClockOffset: admitted.filter((c) => c.assumedOffset).length,
    windowStartUtc: first ? first.deviceStartUtc : null,
    windowEndUtc: last ? last.deviceEndUtc : null,
  };
}

/** Motivos de recusa de uma janela, antes de qualquer chamada de rede. */
export type SealWindowProblem =
  | 'inicio_invalido'
  | 'fim_invalido'
  | 'janela_invertida'
  | 'janela_longa'
  | 'janela_no_futuro'
  | 'janela_vazia';

export interface SealWindowCheck {
  readonly ok: boolean;
  readonly problem?: SealWindowProblem;
  readonly fromUtc?: string;
  readonly toUtc?: string;
  readonly message?: string;
}

/**
 * Espelha a admissão do servidor (`admitSealRequest`) para o operador não
 * descobrir o erro depois do clique: janela sã, no máximo 24h, não futura.
 */
export function checkSealWindow(fromIso: string, toIso: string, nowMs: number): SealWindowCheck {
  const fromMs = parseInstant(fromIso);
  const toMs = parseInstant(toIso);
  if (fromMs === null) {
    return { ok: false, problem: 'inicio_invalido', message: 'Informe o início da janela.' };
  }
  if (toMs === null) {
    return { ok: false, problem: 'fim_invalido', message: 'Informe o fim da janela.' };
  }
  if (toMs <= fromMs) {
    return {
      ok: false,
      problem: 'janela_invertida',
      message: 'O fim da janela precisa ser depois do início.',
    };
  }
  if (toMs - fromMs > SEAL_MAX_WINDOW_MS) {
    return {
      ok: false,
      problem: 'janela_longa',
      message: 'A janela passa de 24 horas. Estreite o período e sele antes.',
    };
  }
  if (fromMs > nowMs + SEAL_FUTURE_TOLERANCE_MS) {
    return {
      ok: false,
      problem: 'janela_no_futuro',
      message: 'A janela começa no futuro — confira o relógio do computador.',
    };
  }
  return { ok: true, fromUtc: isoUtc(fromMs), toUtc: isoUtc(toMs) };
}

export interface SealRequestBody {
  readonly action: 'seal';
  readonly camera_id: string;
  readonly requested_from_utc: string;
  readonly requested_to_utc: string;
  readonly segments: readonly EvidenceSegment[];
  readonly transformations: readonly EvidenceTransformation[];
  readonly pixels_altered: boolean;
}

/** Corpo exato que a edge aceita — snake_case e sem nenhum campo do servidor. */
export function buildSealRequestBody(input: {
  cameraId: string;
  fromUtc: string;
  toUtc: string;
  segments: readonly EvidenceSegment[];
  transformations: readonly EvidenceTransformation[];
  pixelsAltered: boolean;
}): SealRequestBody {
  return {
    action: 'seal',
    camera_id: input.cameraId,
    requested_from_utc: input.fromUtc,
    requested_to_utc: input.toUtc,
    segments: input.segments,
    transformations: input.transformations,
    pixels_altered: input.pixelsAltered,
  };
}

/** Rótulo humano de cada motivo de descarte. */
export const SEAL_SKIP_LABEL: Record<SealSkipReason, string> = {
  sem_checksum: 'sem checksum SHA-256 registrado',
  checksum_invalido: 'checksum fora do formato (64 hex)',
  sem_tamanho: 'sem tamanho de arquivo',
  sem_captura: 'sem carimbo do equipamento',
  captura_invalida: 'carimbo do equipamento inválido',
  duracao_invalida: 'duração negativa',
  sem_recebimento: 'sem instante de recebimento',
};
