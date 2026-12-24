/**
 * N-043 da auditoria: a documentação promete os presets "Discreto", "Padrão" e
 * "Urgente" e `grep -rn "Discreto\|'Urgente'" src` dava **0**. Só havia
 * configuração por severidade — 6 campos × 4 severidades = 24 números para o
 * dono ajustar à mão numa tela de vigilância.
 *
 * Estes testes fixam o contrato dos presets e, principalmente, que a tela
 * consegue dizer "personalizado" em vez de marcar um preset errado.
 */
import { describe, it, expect } from 'vitest';
import {
  NOMES_DE_PRESET,
  PRESETS_DE_SOM,
  ROTULOS_DE_PRESET,
  DESCRICOES_DE_PRESET,
  configuracaoDoPreset,
  presetDaConfiguracao,
  ehNomeDePreset,
} from '@/lib/alertSoundPresets';
import { getSoundSettings, updateSoundSettings } from '@/lib/alertSounds';
import type { AlertSeverity, SoundSettings } from '@/lib/alertSounds';

const SEVERIDADES: AlertSeverity[] = ['low', 'medium', 'high', 'critical'];

describe('PRESETS_DE_SOM', () => {
  it('são exatamente os três nomes que a documentação promete', () => {
    expect([...NOMES_DE_PRESET]).toEqual(['discreto', 'padrao', 'urgente']);
    expect(ROTULOS_DE_PRESET.discreto).toBe('Discreto');
    expect(ROTULOS_DE_PRESET.padrao).toBe('Padrão');
    expect(ROTULOS_DE_PRESET.urgente).toBe('Urgente');
  });

  it('cada preset cobre as 4 severidades com os 6 campos', () => {
    for (const nome of NOMES_DE_PRESET) {
      for (const s of SEVERIDADES) {
        const c = PRESETS_DE_SOM[nome][s];
        expect(typeof c.frequency, `${nome}.${s}.frequency`).toBe('number');
        expect(typeof c.duration).toBe('number');
        expect(typeof c.volume).toBe('number');
        expect(typeof c.beeps).toBe('number');
        expect(typeof c.interval).toBe('number');
        expect(['sine', 'square', 'triangle', 'sawtooth']).toContain(c.tone);
      }
    }
  });

  it('volume sempre dentro de 0 e 1 — fora disso o Web Audio satura', () => {
    for (const nome of NOMES_DE_PRESET) {
      for (const s of SEVERIDADES) {
        const v = PRESETS_DE_SOM[nome][s].volume;
        expect(v, `${nome}.${s}`).toBeGreaterThan(0);
        expect(v, `${nome}.${s}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('a severidade cresce dentro de cada preset: volume e bipes nunca caem', () => {
    for (const nome of NOMES_DE_PRESET) {
      const p = PRESETS_DE_SOM[nome];
      expect(p.low.volume, nome).toBeLessThanOrEqual(p.medium.volume);
      expect(p.medium.volume, nome).toBeLessThanOrEqual(p.high.volume);
      expect(p.high.volume, nome).toBeLessThanOrEqual(p.critical.volume);
      expect(p.low.beeps, nome).toBeLessThanOrEqual(p.critical.beeps);
    }
  });

  it('discreto é mais baixo que padrão, e urgente mais alto, em toda severidade', () => {
    for (const s of SEVERIDADES) {
      expect(PRESETS_DE_SOM.discreto[s].volume, s).toBeLessThan(PRESETS_DE_SOM.padrao[s].volume);
      expect(PRESETS_DE_SOM.urgente[s].volume, s).toBeGreaterThan(PRESETS_DE_SOM.padrao[s].volume);
    }
  });

  it('cada preset tem descrição própria, para a tela explicar a escolha', () => {
    const descricoes = NOMES_DE_PRESET.map((n) => DESCRICOES_DE_PRESET[n]);
    expect(new Set(descricoes).size).toBe(3);
    for (const d of descricoes) expect(d.length).toBeGreaterThan(20);
  });
});

describe('configuracaoDoPreset', () => {
  it('devolve cópia: mexer no resultado não contamina a constante', () => {
    const copia = configuracaoDoPreset('padrao');
    copia.critical.volume = 0.01;
    expect(PRESETS_DE_SOM.padrao.critical.volume).toBe(0.7);
  });
});

describe('presetDaConfiguracao', () => {
  it('reconhece cada preset a partir da configuração', () => {
    for (const nome of NOMES_DE_PRESET) {
      expect(presetDaConfiguracao(configuracaoDoPreset(nome))).toBe(nome);
    }
  });

  it('um único campo diferente já é "personalizado" — não marca preset errado', () => {
    const quase: SoundSettings = configuracaoDoPreset('padrao');
    quase.high.beeps = 9;
    expect(presetDaConfiguracao(quase)).toBe('personalizado');
  });

  it('timbre diferente também conta', () => {
    const quase: SoundSettings = configuracaoDoPreset('urgente');
    quase.low.tone = 'sine';
    expect(presetDaConfiguracao(quase)).toBe('personalizado');
  });
});

describe('ehNomeDePreset', () => {
  it('aceita só os três nomes', () => {
    expect(ehNomeDePreset('discreto')).toBe(true);
    expect(ehNomeDePreset('urgente')).toBe(true);
    expect(ehNomeDePreset('personalizado')).toBe(false);
    expect(ehNomeDePreset('')).toBe(false);
    expect(ehNomeDePreset(null)).toBe(false);
    expect(ehNomeDePreset(3)).toBe(false);
  });
});

describe('integração com alertSounds', () => {
  it('aplicar um preset troca a configuração efetiva do módulo de som', () => {
    updateSoundSettings(configuracaoDoPreset('urgente'));
    expect(presetDaConfiguracao(getSoundSettings())).toBe('urgente');

    updateSoundSettings(configuracaoDoPreset('discreto'));
    const atual = getSoundSettings();
    expect(presetDaConfiguracao(atual)).toBe('discreto');
    expect(atual.critical.volume).toBe(PRESETS_DE_SOM.discreto.critical.volume);

    // Volta ao padrão para não vazar estado para outro teste do mesmo arquivo.
    updateSoundSettings(configuracaoDoPreset('padrao'));
    expect(presetDaConfiguracao(getSoundSettings())).toBe('padrao');
  });
});
