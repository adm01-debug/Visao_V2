import { describe, it, expect } from 'vitest';
import {
  clipNoInstante,
  fimDoClip,
  instanteNoPercentual,
  janelaDosClips,
  montarFaixas,
  posicaoDoInstante,
} from '@/lib/recordingsTimeline';

const clip = (id: string, camera: string, inicio: string, duracao: number) => ({
  id,
  camera_id: camera,
  start_time: inicio,
  duration: duracao,
  camera_name: camera === 'cam-1' ? 'Portaria' : 'Garagem',
});

describe('recordingsTimeline', () => {
  it('calcula o fim pelo end_time ou pela duracao', () => {
    expect(
      fimDoClip({
        id: 'a',
        camera_id: 'c',
        start_time: '2026-12-01T10:00:00Z',
        duration: 30,
      }).toISOString()
    ).toBe('2026-12-01T10:00:30.000Z');
    expect(
      fimDoClip({
        id: 'a',
        camera_id: 'c',
        start_time: '2026-12-01T10:00:00Z',
        duration: 30,
        end_time: '2026-12-01T10:05:00Z',
      }).toISOString()
    ).toBe('2026-12-01T10:05:00.000Z');
  });

  it('devolve null quando nao ha clips', () => {
    expect(janelaDosClips([])).toBeNull();
  });

  it('cobre do inicio mais antigo ao fim mais recente', () => {
    const janela = janelaDosClips([
      clip('a', 'cam-1', '2026-12-01T10:00:00Z', 60),
      clip('b', 'cam-2', '2026-12-01T09:00:00Z', 120),
    ]);
    expect(janela?.inicio.toISOString()).toBe('2026-12-01T09:00:00.000Z');
    expect(janela?.fim.toISOString()).toBe('2026-12-01T10:01:00.000Z');
  });

  it('agrupa por camera com percentuais corretos', () => {
    const grupos = montarFaixas(
      [
        clip('a', 'cam-1', '2026-12-01T10:00:00Z', 60),
        clip('b', 'cam-2', '2026-12-01T11:00:00Z', 60),
      ],
      (id) => (id === 'cam-1' ? 'Portaria' : 'Garagem')
    );
    expect(grupos.map((g) => g.cameraName)).toEqual(['Garagem', 'Portaria']);
    const portaria = grupos.find((g) => g.cameraId === 'cam-1')!;
    expect(portaria.faixas[0].esquerda).toBe(0);
    // Janela = 09:00 -> 11:01 (7.320 s): 120 s de clip = 120/7320 da largura.
    expect(portaria.faixas[0].largura).toBeCloseTo((120 / 7320) * 100, 5);
    expect(portaria.duracaoSegundos).toBe(60);
    const garagem = grupos.find((g) => g.cameraId === 'cam-2')!;
    expect(garagem.faixas[0].esquerda).toBeCloseTo((7200 / 7320) * 100, 5);
    expect(garagem.faixas[0].largura).toBeCloseTo((120 / 7320) * 100, 5);
  });

  it('mantem uma largura minima para clip muito curto', () => {
    const grupos = montarFaixas(
      [
        clip('a', 'cam-1', '2026-12-01T00:00:00Z', 1),
        clip('b', 'cam-1', '2026-12-01T23:59:59Z', 1),
      ],
      () => 'Portaria'
    );
    grupos[0].faixas.forEach((faixa) => expect(faixa.largura).toBeGreaterThanOrEqual(0.4));
  });

  it('encontra o clip que cobre o instante na camera certa', () => {
    const clips = [clip('a', 'cam-1', '2026-12-01T10:00:00Z', 60)];
    expect(clipNoInstante(clips, new Date('2026-12-01T10:00:30Z'), 'cam-1')?.id).toBe('a');
    expect(clipNoInstante(clips, new Date('2026-12-01T10:00:30Z'), 'cam-2')).toBeNull();
    expect(clipNoInstante(clips, new Date('2026-12-01T10:02:00Z'), 'cam-1')).toBeNull();
  });

  it('converte percentual em instante e volta', () => {
    const janela = {
      inicio: new Date('2026-12-01T00:00:00Z'),
      fim: new Date('2026-12-01T12:00:00Z'),
    };
    const meio = instanteNoPercentual(50, janela);
    expect(meio.toISOString()).toBe('2026-12-01T06:00:00.000Z');
    expect(posicaoDoInstante(meio, janela)).toBe(50);
    expect(posicaoDoInstante('2026-11-30T00:00:00Z', janela)).toBe(0);
    expect(posicaoDoInstante('2026-12-02T00:00:00Z', janela)).toBe(100);
  });
});
