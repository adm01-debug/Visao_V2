/**
 * Casamento 1:N local sobre descritores do face-api.js.
 *
 * O reconhecimento facial do sistema roda em duas famílias de modelo que
 * **nunca se comparam entre si**:
 *
 *  - face-api (`face-api-128`, 128D, distância euclidiana): é o que a tela
 *    cadastra hoje (`generate-face-encoding`) e o que `useFaceAPI` extrai do
 *    frame;
 *  - ArcFace (`arcface_r100_v1`, 512D, cosseno): é a galeria
 *    `face_embeddings`, julgada por `./referenceMatch`.
 *
 * Misturar as réguas produziria acusação errada: cosseno entre 128 e 512 é
 * recusa. Este módulo aplica a régua euclidiana do face-api e é puro (sem
 * rede, sem relógio), para poder ser testado.
 *
 * Diferente da versão anterior (`compareFaces` remoto), **nada aqui inventa
 * resultado**: sem galeria, o veredito é `empty_gallery`; sem semelhança
 * mensurável, `incomparable` — nunca "pessoa desconhecida" por silêncio.
 */

/** Modelo cujo descritor este módulo sabe medir. */
export const LOCAL_FACE_MODEL_VERSION = 'face-api-128';

/** Dimensão do descritor do face-api (`faceRecognitionNet`). */
export const LOCAL_FACE_DIM = 128;

/**
 * Corte padrão em distância euclidiana. O face-api documenta 0,6 como
 * referência; acima disso o par é outra pessoa para efeito prático.
 */
export const DEFAULT_FACE_DISTANCE_THRESHOLD = 0.6;

/** Marge de folga: entre `threshold` e `threshold + margin` só há candidato. */
export const FACE_CANDIDATE_MARGIN = 0.08;

/** Diferença mínima entre 1º e 2º colocados para afirmar o 1º. */
export const FACE_AMBIGUITY_MARGIN = 0.03;

/** Teto de resultados devolvidos. */
export const MAX_LOCAL_MATCHES = 10;

export type LocalFaceMatchVerdict =
  /** Abaixo do corte e isolado do segundo colocado. */
  | 'identified'
  /** Dentro da folga do corte, ou acima dele mas sem isolamento: confira. */
  | 'candidate'
  /** Primeiro e segundo empatados abaixo do corte. */
  | 'ambiguous'
  /** Medido e claramente distante. */
  | 'unidentified'
  /** Descritor de modelo/dimensão incompatível: não foi medido. */
  | 'incomparable';

export type LocalFaceMatchRejection =
  'query_descriptor_missing' | 'query_descriptor_degenerate' | 'empty_gallery';

export interface LocalFaceGalleryEntry {
  readonly id: string;
  readonly personId: string;
  readonly personName: string | null;
  readonly listType: string | null;
  readonly descriptor: readonly number[];
  /** Versão do modelo do descritor (`face-api-128`). */
  readonly modelVersion: string;
}

export interface LocalFaceMatch {
  readonly id: string;
  readonly personId: string;
  readonly personName: string | null;
  readonly listType: string | null;
  /** `null` quando a comparação não foi possível. */
  readonly distance: number | null;
  readonly similarity: number | null;
  readonly verdict: LocalFaceMatchVerdict;
  readonly rationale: string;
}

export interface LocalFaceMatchOutcome {
  readonly matches: readonly LocalFaceMatch[];
  readonly best: LocalFaceMatch | null;
  readonly comparedCount: number;
  readonly incomparableCount: number;
  readonly threshold: number;
}

export type LocalFaceMatchResponse =
  | { readonly ok: true; readonly outcome: LocalFaceMatchOutcome }
  | { readonly ok: false; readonly reason: LocalFaceMatchRejection };

const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * Distância euclidiana entre dois descritores. `null` (e nunca `Infinity`
 * ou 0) quando a comparação não é possível.
 */
export function euclideanDistance(a: readonly number[], b: readonly number[]): number | null {
  if (a.length === 0 || a.length !== b.length) return null;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const av = a[i];
    const bv = b[i];
    if (!isFiniteNumber(av) || !isFiniteNumber(bv)) return null;
    const d = av - bv;
    sum += d * d;
  }
  const dist = Math.sqrt(sum);
  return Number.isFinite(dist) ? dist : null;
}

const toSimilarity = (distance: number): number => {
  const s = 1 - distance / 2;
  return s < 0 ? 0 : s > 1 ? 1 : s;
};

export function matchLocalFace(
  descriptor: readonly number[],
  gallery: readonly LocalFaceGalleryEntry[],
  rawThreshold: number = DEFAULT_FACE_DISTANCE_THRESHOLD,
  modelVersion: string = LOCAL_FACE_MODEL_VERSION
): LocalFaceMatchResponse {
  if (!Array.isArray(descriptor) || descriptor.length === 0) {
    return { ok: false, reason: 'query_descriptor_missing' };
  }
  const usable = descriptor.every(isFiniteNumber) && descriptor.some((v) => v !== 0);
  if (!usable) {
    return { ok: false, reason: 'query_descriptor_degenerate' };
  }
  if (gallery.length === 0) {
    return { ok: false, reason: 'empty_gallery' };
  }
  const threshold =
    isFiniteNumber(rawThreshold) && rawThreshold > 0
      ? rawThreshold
      : DEFAULT_FACE_DISTANCE_THRESHOLD;

  const scored = gallery.map((entry) => {
    if (entry.modelVersion !== modelVersion || entry.descriptor.length !== descriptor.length) {
      return { entry, distance: null as number | null };
    }
    return { entry, distance: euclideanDistance(descriptor, entry.descriptor) };
  });

  const comparable = scored.filter(
    (s): s is { entry: LocalFaceGalleryEntry; distance: number } => s.distance !== null
  );
  const incomparableCount = scored.length - comparable.length;

  // Ordem determinística: distância asc, empate pelo id asc.
  comparable.sort((x, y) => {
    if (x.distance !== y.distance) return x.distance - y.distance;
    return x.entry.id < y.entry.id ? -1 : x.entry.id > y.entry.id ? 1 : 0;
  });

  const top = comparable[0]?.distance ?? null;
  const second = comparable[1]?.distance ?? null;
  const candidateCeiling = threshold + FACE_CANDIDATE_MARGIN;
  const ambiguousTop =
    top !== null &&
    second !== null &&
    top <= threshold &&
    Math.abs(second - top) < FACE_AMBIGUITY_MARGIN;

  const decide = (
    distance: number,
    isTop: boolean
  ): { verdict: LocalFaceMatchVerdict; rationale: string } => {
    if (distance > candidateCeiling) {
      return {
        verdict: 'unidentified',
        rationale: `Distância ${distance.toFixed(3)} acima do teto de candidatura.`,
      };
    }
    if (distance > threshold) {
      return {
        verdict: 'candidate',
        rationale: `Distância ${distance.toFixed(3)} dentro da folga do corte; não confirmada.`,
      };
    }
    if (isTop && ambiguousTop) {
      return {
        verdict: 'ambiguous',
        rationale: 'Primeiro e segundo colocados empatados; exige conferência humana.',
      };
    }
    if (!isTop) {
      return {
        verdict: 'candidate',
        rationale: 'Abaixo do corte, mas não é o melhor resultado da galeria.',
      };
    }
    return {
      verdict: 'identified',
      rationale: `Distância ${distance.toFixed(3)} abaixo do corte e isolada do segundo colocado.`,
    };
  };

  const matches: LocalFaceMatch[] = comparable.slice(0, MAX_LOCAL_MATCHES).map((s, index) => {
    const { verdict, rationale } = decide(s.distance, index === 0);
    return {
      id: s.entry.id,
      personId: s.entry.personId,
      personName: s.entry.personName,
      listType: s.entry.listType,
      distance: s.distance,
      similarity: toSimilarity(s.distance),
      verdict,
      rationale,
    };
  });

  for (const s of scored.filter((x) => x.distance === null).slice(0, MAX_LOCAL_MATCHES)) {
    matches.push({
      id: s.entry.id,
      personId: s.entry.personId,
      personName: s.entry.personName,
      listType: s.entry.listType,
      distance: null,
      similarity: null,
      verdict: 'incomparable',
      rationale: `Cadastro em outro modelo (${s.entry.modelVersion}); comparação não foi feita.`,
    });
  }

  const best = matches.find((m) => m.distance !== null) ?? null;

  return {
    ok: true,
    outcome: {
      matches,
      best,
      comparedCount: comparable.length,
      incomparableCount,
      threshold,
    },
  };
}

/** Frase de recusa; a tela nunca inventa o motivo de uma busca não feita. */
export function describeLocalFaceRejection(reason: LocalFaceMatchRejection): string {
  switch (reason) {
    case 'query_descriptor_missing':
      return 'Nenhum rosto utilizável no quadro.';
    case 'query_descriptor_degenerate':
      return 'O descritor do rosto é inválido; refaça a captura.';
    case 'empty_gallery':
      return 'Não há cadastros faciais para comparar.';
    default:
      return 'Comparação inválida.';
  }
}

/** Verdadeiro quando o veredito autoriza tratar a pessoa como identificada. */
export function isIdentified(match: LocalFaceMatch | null | undefined): match is LocalFaceMatch {
  return !!match && (match.verdict === 'identified' || match.verdict === 'candidate');
}
