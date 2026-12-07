import { describe, expect, it } from 'vitest';
import { indiceDoNivel, qualidadesDisponiveis, rotuloDeAltura } from '@/lib/streamQuality';

describe('rotuloDeAltura', () => {
  it('rotula 4K e QHD em vez de achatar tudo em 1080p', () => {
    expect(rotuloDeAltura(2160)).toBe('2160p');
    expect(rotuloDeAltura(1440)).toBe('1440p');
    expect(rotuloDeAltura(1080)).toBe('1080p');
    expect(rotuloDeAltura(720)).toBe('720p');
    expect(rotuloDeAltura(480)).toBe('480p');
    expect(rotuloDeAltura(360)).toBe('360p');
  });

  it('trata altura fora da lista canonica pelo degrau mais proximo abaixo', () => {
    expect(rotuloDeAltura(2000)).toBe('1440p');
    expect(rotuloDeAltura(900)).toBe('720p');
  });

  it('devolve nulo abaixo de 360 e para valor invalido', () => {
    expect(rotuloDeAltura(240)).toBeNull();
    expect(rotuloDeAltura(Number.NaN)).toBeNull();
  });
});

describe('qualidadesDisponiveis', () => {
  it('lista auto na frente e sem repetir rotulo, da maior para a menor', () => {
    expect(qualidadesDisponiveis([720, 2160, 720, 1080])).toEqual([
      'auto',
      '2160p',
      '1080p',
      '720p',
    ]);
  });

  it('ignora niveis sem altura util', () => {
    expect(qualidadesDisponiveis([0, 120])).toEqual(['auto']);
  });
});

describe('indiceDoNivel', () => {
  const levels = [{ height: 2160 }, { height: 1080 }, { height: 720 }];

  it('acha o nivel exato', () => {
    expect(indiceDoNivel(levels, '2160p')).toBe(0);
    expect(indiceDoNivel(levels, '1080p')).toBe(1);
  });

  it('cai no nivel mais proximo quando nao existe o exato', () => {
    expect(indiceDoNivel(levels, '1440p')).toBe(1);
  });

  it('devolve -1 para auto ou lista vazia', () => {
    expect(indiceDoNivel(levels, 'auto')).toBe(-1);
    expect(indiceDoNivel([], '1080p')).toBe(-1);
  });
});
