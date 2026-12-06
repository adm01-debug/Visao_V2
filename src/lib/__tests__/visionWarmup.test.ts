import { describe, expect, it } from 'vitest';
import { aquecerModelo, classeWarmup, rotuloWarmup } from '@/lib/vision/warmup';

describe('warmup declarado do modelo (N-113)', () => {
  it('conclui com sucesso e registra o instante', async () => {
    const antes = Date.now();
    const snap = await aquecerModelo(async () => {});
    expect(snap.status).toBe('ready');
    expect(snap.erro).toBeNull();
    expect(snap.prontoEm).toBeGreaterThanOrEqual(antes);
  });

  it('converte falha de carregamento em estado de erro legivel', async () => {
    const snap = await aquecerModelo(async () => {
      throw new Error('modelo indisponivel');
    });
    expect(snap.status).toBe('error');
    expect(snap.erro).toBe('modelo indisponivel');
    expect(snap.prontoEm).toBeNull();
  });

  it('nao propaga excecao da carga', async () => {
    await expect(
      aquecerModelo(async () => {
        throw new Error('x');
      })
    ).resolves.toMatchObject({ status: 'error' });
  });

  it('rotula cada estado sem confundir "aquecendo" com "nada detectado"', () => {
    expect(rotuloWarmup('idle')).toBe('Modelo nao iniciado');
    expect(rotuloWarmup('warming')).toBe('Aquecendo modelo');
    expect(rotuloWarmup('ready')).toBe('Modelo pronto');
    expect(rotuloWarmup('error')).toBe('Falha ao aquecer');
  });

  it('da cor distinta por estado', () => {
    const classes = new Set(
      (['idle', 'warming', 'ready', 'error'] as const).map((s) => classeWarmup(s))
    );
    expect(classes.size).toBe(4);
  });
});
