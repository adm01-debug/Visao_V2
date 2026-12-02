/**
 * O volume geral tem de chegar ao ganho do oscilador.
 *
 * Defeito que este teste fixa: `globalVolume` era carregado do localStorage,
 * limitado e persistido por `setSoundVolume`, mas nunca entrava em nenhuma
 * reproducao — os 3 chamadores de `playBeep` passavam so `config.volume`.
 * Mover o controle geral nao tinha efeito algum.
 *
 * O teste mede o que o usuario de fato ouve: o valor que chega em
 * `GainNode.gain.linearRampToValueAtTime`.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

/** Captura os ganhos pedidos ao AudioContext durante um teste. */
const ganhosPedidos: number[] = [];

class FakeGain {
  gain = {
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: (v: number) => ganhosPedidos.push(v),
    exponentialRampToValueAtTime: vi.fn(),
  };
  connect = vi.fn();
}

class FakeOscillator {
  type = 'sine';
  frequency = { setValueAtTime: vi.fn(), value: 0 };
  connect = vi.fn();
  start = vi.fn();
  onended: (() => void) | null = null;
  // playBeep resolve a Promise no onended; sem disparar, o teste trava.
  // O stop real agenda o fim, aqui ele e imediato, na proxima microtask.
  stop() {
    queueMicrotask(() => this.onended?.());
  }
}

class FakeAudioContext {
  state = 'running';
  currentTime = 0;
  destination = {};
  createGain() {
    return new FakeGain();
  }
  createOscillator() {
    return new FakeOscillator();
  }
  resume = vi.fn();
  close = vi.fn();
}

describe('alertSounds — volume geral', () => {
  beforeEach(() => {
    ganhosPedidos.length = 0;
    localStorage.clear();
    vi.resetModules();
    (globalThis as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;
  });

  /** Importa o módulo já com o localStorage preparado, pois ele lê no load. */
  async function carregar(volumePersistido?: number) {
    if (volumePersistido !== undefined) {
      localStorage.setItem('alert-sound-volume', String(volumePersistido));
    }
    return await import('@/lib/alertSounds');
  }

  it('volume geral 100% mantém o volume da severidade', async () => {
    const m = await carregar(1);
    const esperado = m.getSoundSettings().high.volume;
    await m.playAlertSound('high', true);
    expect(ganhosPedidos.length).toBeGreaterThan(0);
    expect(ganhosPedidos[0]).toBeCloseTo(esperado, 5);
  });

  it('volume geral 50% corta o volume da severidade pela metade', async () => {
    const m = await carregar(0.5);
    const base = m.getSoundSettings().high.volume;
    await m.playAlertSound('high', true);
    expect(ganhosPedidos[0]).toBeCloseTo(base * 0.5, 5);
  });

  it('volume geral 0 leva o ganho a zero — era o caso que nao funcionava', async () => {
    const m = await carregar(0);
    await m.playAlertSound('high', true);
    expect(ganhosPedidos[0]).toBe(0);
  });

  it('setSoundVolume em tempo de execucao afeta o som seguinte', async () => {
    const m = await carregar(1);
    const base = m.getSoundSettings().medium.volume;
    m.setSoundVolume(0.25);
    await m.playAlertSound('medium', true);
    expect(ganhosPedidos[0]).toBeCloseTo(base * 0.25, 5);
  });

  it('o ganho efetivo nunca escapa de 0..1', async () => {
    const m = await carregar(1);
    m.setSoundVolume(5); // setSoundVolume limita para 1
    await m.playAlertSound('critical', true);
    for (const g of ganhosPedidos) {
      expect(g).toBeGreaterThanOrEqual(0);
      expect(g).toBeLessThanOrEqual(1);
    }
  });
});
