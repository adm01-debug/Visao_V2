import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FACE_DISTANCE_THRESHOLD,
  describeLocalFaceRejection,
  euclideanDistance,
  isIdentified,
  matchLocalFace,
  type LocalFaceGalleryEntry,
} from '@/lib/faces/localFaceMatch';

const desc = (seed: number): number[] =>
  Array.from({ length: 128 }, (_, i) => Math.sin(seed + i * 0.37));

const entry = (over: Partial<LocalFaceGalleryEntry> = {}): LocalFaceGalleryEntry => ({
  id: 'g1',
  personId: 'p1',
  personName: 'Fulano',
  listType: 'whitelist',
  descriptor: desc(1),
  modelVersion: 'face-api-128',
  ...over,
});

describe('euclideanDistance', () => {
  it('mede vetores do mesmo tamanho', () => {
    expect(euclideanDistance([0, 0], [3, 4])).toBe(5);
  });

  it('recusa tamanhos diferentes e valores não finitos', () => {
    expect(euclideanDistance([1, 2], [1, 2, 3])).toBeNull();
    expect(euclideanDistance([1, NaN], [1, 2])).toBeNull();
    expect(euclideanDistance([], [])).toBeNull();
  });
});

describe('matchLocalFace', () => {
  it('identifica o mesmo vetor e explica o veredito', () => {
    const result = matchLocalFace(desc(1), [entry()]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.outcome.best?.verdict).toBe('identified');
    expect(result.outcome.best?.distance).toBeCloseTo(0);
    expect(result.outcome.best?.personName).toBe('Fulano');
    expect(isIdentified(result.outcome.best)).toBe(true);
  });

  it('devolve unidentified para rosto distante, não "desconhecido sem medição"', () => {
    const original = new Array(128).fill(0);
    original[0] = 1;
    const far = new Array(128).fill(0);
    far[0] = -1;
    const result = matchLocalFace(original, [entry({ descriptor: far })]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.outcome.best?.verdict).toBe('unidentified');
    expect(result.outcome.best?.distance).toBe(2);
  });

  it('marca ambiguous quando o topo empata com o segundo colocado', () => {
    const base = desc(2);
    const twin = base.map((v, i) => (i === 0 ? v + 0.001 : v));
    const result = matchLocalFace(base, [
      entry({ id: 'a', personId: 'pa', descriptor: base }),
      entry({ id: 'b', personId: 'pb', descriptor: twin }),
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.outcome.best?.verdict).toBe('ambiguous');
    expect(isIdentified(result.outcome.best)).toBe(false);
  });

  it('não compara descritor de outro modelo: incomparable, não "não é"', () => {
    const result = matchLocalFace(desc(1), [
      entry({ modelVersion: 'arcface_r100_v1', descriptor: new Array(512).fill(0.1) }),
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.outcome.comparedCount).toBe(0);
    expect(result.outcome.incomparableCount).toBe(1);
    expect(result.outcome.matches[0]?.verdict).toBe('incomparable');
    expect(result.outcome.best).toBeNull();
  });

  it('recusa galeria vazia, descritor ausente e descritor degenerado', () => {
    expect(matchLocalFace(desc(1), [])).toEqual({ ok: false, reason: 'empty_gallery' });
    expect(matchLocalFace([], [entry()])).toEqual({
      ok: false,
      reason: 'query_descriptor_missing',
    });
    expect(matchLocalFace(new Array(128).fill(0), [entry()])).toEqual({
      ok: false,
      reason: 'query_descriptor_degenerate',
    });
  });

  it('usa o corte informado pela configuração da câmera', () => {
    const base = desc(3);
    const near = base.map((v, i) => (i === 0 ? v + 0.4 : v));
    const relaxado = matchLocalFace(base, [entry({ descriptor: near })], 0.9);
    const rigoroso = matchLocalFace(base, [entry({ descriptor: near })], 0.05);
    expect(relaxado.ok).toBe(true);
    expect(rigoroso.ok).toBe(true);
    if (!relaxado.ok || !rigoroso.ok) return;
    expect(relaxado.outcome.threshold).toBe(0.9);
    expect(relaxado.outcome.best?.verdict).toBe('identified');
    expect(rigoroso.outcome.best?.verdict).not.toBe('identified');
    expect(DEFAULT_FACE_DISTANCE_THRESHOLD).toBe(0.6);
  });

  it('descreve cada recusa em português', () => {
    expect(describeLocalFaceRejection('empty_gallery')).toMatch(/cadastros faciais/);
    expect(describeLocalFaceRejection('query_descriptor_missing')).toMatch(/Nenhum rosto/);
    expect(describeLocalFaceRejection('query_descriptor_degenerate')).toMatch(/inválido/);
  });
});
