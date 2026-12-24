import { describe, expect, it } from 'vitest';
import {
  HOLD_MAX_PADRAO_MS,
  opacidadeDaIdade,
  rotuloIdade,
  sustentarDeteccoes,
} from '@/lib/vision/detectionHold';

interface Caixa {
  id: string;
}

const a: Caixa = { id: 'a' };
const b: Caixa = { id: 'b' };

describe('sustentarDeteccoes', () => {
  it('leitura nova aparece com idade zero e sem marca de hold', () => {
    const saida = sustentarDeteccoes<Caixa>([], [a], 0, 1000);
    expect(saida).toEqual([{ leitura: a, idadeMs: 0, sustentada: false }]);
  });

  it('sem leitura nova, segura a anterior e conta a idade', () => {
    const saida = sustentarDeteccoes([a, b], null, 1000, 4000);
    expect(saida.map((x) => x.leitura)).toEqual([a, b]);
    expect(saida.every((x) => x.sustentada)).toBe(true);
    expect(saida[0]!.idadeMs).toBe(3000);
  });

  it('descarta o hold depois do teto', () => {
    const saida = sustentarDeteccoes([a], null, 0, HOLD_MAX_PADRAO_MS + 1);
    expect(saida).toEqual([]);
  });

  it('mantem exatamente no teto', () => {
    const saida = sustentarDeteccoes([a], null, 0, HOLD_MAX_PADRAO_MS);
    expect(saida).toHaveLength(1);
  });

  it('sem leitura anterior nao inventa nada', () => {
    expect(sustentarDeteccoes([], null, 0, 100)).toEqual([]);
  });

  it('lista nova vazia com anterior vazia devolve vazio', () => {
    expect(sustentarDeteccoes([], [], 0, 100)).toEqual([]);
  });
});

describe('rotuloIdade', () => {
  it('formata segundos, minuto e sub-segundo', () => {
    expect(rotuloIdade(300)).toBe('<1s');
    expect(rotuloIdade(3_000)).toBe('3s');
    expect(rotuloIdade(65_000)).toBe('1m 5s');
    expect(rotuloIdade(120_000)).toBe('2m');
  });
});

describe('opacidadeDaIdade', () => {
  it('comeca em 1, decresce e nunca abaixo de 0,35', () => {
    expect(opacidadeDaIdade(0)).toBe(1);
    expect(opacidadeDaIdade(HOLD_MAX_PADRAO_MS / 2)).toBeCloseTo(0.675, 3);
    expect(opacidadeDaIdade(HOLD_MAX_PADRAO_MS * 10)).toBe(0.35);
  });
});
