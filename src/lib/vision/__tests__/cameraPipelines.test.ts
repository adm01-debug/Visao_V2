import { describe, expect, it } from 'vitest';
import { interpretarDeteccoes } from '@/lib/vision/cameraPipelines';

describe('interpretarDeteccoes', () => {
  it('converte boundingBox da edge no envelope Box', () => {
    const faces = interpretarDeteccoes({
      faces: [{ boundingBox: { x: 0.1, y: 0.2, width: 0.3, height: 0.4 }, confidence: 0.92 }],
    });
    expect(faces).toHaveLength(1);
    expect(faces[0]?.box).toEqual({ x: 0.1, y: 0.2, w: 0.3, h: 0.4 });
    expect(faces[0]?.score).toBe(0.92);
  });

  it('aceita o formato curto box/w/h', () => {
    const faces = interpretarDeteccoes({
      detections: [{ box: { x: 0, y: 0, w: 0.5, h: 0.5 }, score: 0.7, face_id: 'f-1' }],
    });
    expect(faces[0]?.id).toBe('f-1');
    expect(faces[0]?.box.w).toBe(0.5);
  });

  it('anti_spoof_passed=false vira suspeita; ausente não afirma', () => {
    const [suspeita, neutra] = interpretarDeteccoes({
      faces: [
        { box: { x: 0, y: 0, w: 1, h: 1 }, score: 1, anti_spoof_passed: false },
        { box: { x: 0, y: 0, w: 1, h: 1 }, score: 1 },
      ],
    });
    expect(suspeita?.spoofSuspect).toBe(true);
    expect(neutra && 'spoofSuspect' in neutra).toBe(false);
  });

  it('lista vazia é resposta legítima', () => {
    expect(interpretarDeteccoes({ faces: [] })).toEqual([]);
  });

  it('corpo sem lista é falha declarada, nunca cena vazia', () => {
    expect(() => interpretarDeteccoes({ faces: 'nada' })).toThrow(/lista de faces/);
  });

  it('caixa inválida é falha declarada', () => {
    expect(() => interpretarDeteccoes({ faces: [{ box: { x: 'a' }, score: 0.5 }] })).toThrow(
      /caixa inválida/
    );
  });
});
