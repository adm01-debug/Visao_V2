import { describe, expect, it } from 'vitest';
import { matchesRuleZone } from '../matchesRuleZone';
import { normalizeZoneGeometry } from '@/types/zones/helpers';
import type { ZoneLike } from '../matchesRuleZone';

// Formato real gravado por `components/zones/ZoneEditorSheet.tsx:118`.
const quadrado = {
  shape: 'polygon' as const,
  coordinates: [
    { x: 0.1, y: 0.1 },
    { x: 0.5, y: 0.1 },
    { x: 0.5, y: 0.5 },
    { x: 0.1, y: 0.5 },
  ],
  opacity: 0.3,
};

function mapaDeZonas(row: unknown, extra: Partial<ZoneLike> = {}): Map<string, ZoneLike> {
  return new Map([['z1', { id: 'z1', is_active: true, points: row, ...extra }]]);
}

describe('normalizeZoneGeometry', () => {
  it('le o formato do editor (coordinates)', () => {
    expect(normalizeZoneGeometry(quadrado)?.points).toHaveLength(4);
  });

  it('le o formato legado (points)', () => {
    const geo = normalizeZoneGeometry({ shape: 'polygon', points: quadrado.coordinates });
    expect(geo?.shape).toBe('polygon');
    expect(geo?.points).toHaveLength(4);
  });

  it('le o poligono em array puro', () => {
    expect(normalizeZoneGeometry(quadrado.coordinates)?.shape).toBe('polygon');
  });

  it('recusa zona sem pontos', () => {
    expect(normalizeZoneGeometry({ shape: 'polygon', coordinates: [] })).toBeNull();
    expect(normalizeZoneGeometry(null)).toBeNull();
  });
});

describe('matchesRuleZone com zona lida do banco', () => {
  it('regra sem zona sempre casa', () => {
    expect(matchesRuleZone({}, { point: { x: 99, y: 99 } }, mapaDeZonas(quadrado))).toBe(true);
  });

  it('ponto dentro do poligono casa (coordinates)', () => {
    expect(
      matchesRuleZone({ zone_id: 'z1' }, { point: { x: 0.3, y: 0.3 } }, mapaDeZonas(quadrado))
    ).toBe(true);
  });

  it('ponto fora do poligono nao casa', () => {
    expect(
      matchesRuleZone({ zone_id: 'z1' }, { point: { x: 0.9, y: 0.9 } }, mapaDeZonas(quadrado))
    ).toBe(false);
  });

  it('bounding box com centro dentro casa', () => {
    const box = { x: 0.2, y: 0.2, width: 0.1, height: 0.1 };
    expect(matchesRuleZone({ zone_id: 'z1' }, { bounding_box: box }, mapaDeZonas(quadrado))).toBe(
      true
    );
  });

  it('zona inativa nao casa', () => {
    const mapa = mapaDeZonas(quadrado, { is_active: false });
    expect(matchesRuleZone({ zone_id: 'z1' }, { point: { x: 0.3, y: 0.3 } }, mapa)).toBe(false);
  });

  it('zona inexistente falha fechado', () => {
    expect(
      matchesRuleZone({ zone_id: 'zz' }, { point: { x: 0.3, y: 0.3 } }, mapaDeZonas(quadrado))
    ).toBe(false);
  });

  it('circulo usa centro e raio', () => {
    const circulo = { shape: 'circle', coordinates: [], center: { x: 0.5, y: 0.5 }, radius: 0.2 };
    expect(
      matchesRuleZone({ zone_id: 'z1' }, { point: { x: 0.55, y: 0.5 } }, mapaDeZonas(circulo))
    ).toBe(true);
    expect(
      matchesRuleZone({ zone_id: 'z1' }, { point: { x: 0.9, y: 0.5 } }, mapaDeZonas(circulo))
    ).toBe(false);
  });
});
