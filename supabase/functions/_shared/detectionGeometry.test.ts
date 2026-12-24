import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { normalizeBoundingBox, sanitizeDetections } from './detectionGeometry.ts';

const caixaValida = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };

Deno.test('normalizeBoundingBox: aceita caixa normalizada', () => {
  assertEquals(normalizeBoundingBox(caixaValida), caixaValida);
});

Deno.test('normalizeBoundingBox: aceita aliases left/top/w/h', () => {
  assertEquals(normalizeBoundingBox({ left: 0.1, top: 0.2, w: 0.3, h: 0.4 }), caixaValida);
});

Deno.test('normalizeBoundingBox: recusa coordenada fora de 0..1 (pixels)', () => {
  assertEquals(normalizeBoundingBox({ x: 120, y: 40, width: 80, height: 60 }), null);
});

Deno.test('normalizeBoundingBox: recusa largura/altura zero ou negativa', () => {
  assertEquals(normalizeBoundingBox({ x: 0.1, y: 0.1, width: 0, height: 0.2 }), null);
  assertEquals(normalizeBoundingBox({ x: 0.1, y: 0.1, width: 0.2, height: -0.1 }), null);
});

Deno.test('normalizeBoundingBox: recusa caixa que passa da borda', () => {
  assertEquals(normalizeBoundingBox({ x: 0.9, y: 0.1, width: 0.5, height: 0.2 }), null);
});

Deno.test('normalizeBoundingBox: recusa NaN, string e nulo', () => {
  assertEquals(normalizeBoundingBox({ x: NaN, y: 0, width: 0.2, height: 0.2 }), null);
  assertEquals(normalizeBoundingBox({ x: '0.1', y: 0, width: 0.2, height: 0.2 }), null);
  assertEquals(normalizeBoundingBox(null), null);
});

Deno.test('sanitizeDetections: mantem deteccao valida com caixa', () => {
  const out = sanitizeDetections([{ type: 'person', label: 'pessoa', bounding_box: caixaValida }]);
  assertEquals(out.length, 1);
  assertEquals(out[0]?.bounding_box, caixaValida);
  assertEquals(out[0]?.type, 'person');
});

Deno.test('sanitizeDetections: remove caixa invalida e preserva o resto', () => {
  const out = sanitizeDetections([
    { type: 'person', label: 'pessoa', bounding_box: { x: 100, y: 100, width: 10, height: 10 } },
  ]);
  assertEquals(out.length, 1);
  assertEquals('bounding_box' in (out[0] ?? {}), false);
  assertEquals(out[0]?.label, 'pessoa');
});

Deno.test('sanitizeDetections: entrada que nao e lista vira lista vazia', () => {
  assertEquals(sanitizeDetections(undefined), []);
  assertEquals(sanitizeDetections({ detections: [] }), []);
});
