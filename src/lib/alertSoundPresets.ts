/**
 * Presets nomeados de som de alerta — "Discreto", "Padrão" e "Urgente".
 *
 * `docs/.../FUNCIONALIDADES_COMPLETAS.md` promete esses três nomes (N-043 da
 * auditoria) e `src/lib/alertSounds.ts` só expunha configuração por severidade:
 * frequência, duração, volume, número de bipes, intervalo e timbre, seis campos
 * por severidade, quatro severidades. Vinte e quatro números para o dono ajustar
 * à mão, numa tela de vigilância.
 *
 * Um preset é um `SoundSettings` completo. Trocar de preset é uma chamada de
 * `updateSoundSettings`, e a persistência é a que o módulo já tinha
 * (localStorage, por navegador). Nenhuma tabela, nenhum segredo.
 */
import type { AlertSeverity, SoundConfig, SoundSettings } from '@/lib/alertSounds';

export const NOMES_DE_PRESET = ['discreto', 'padrao', 'urgente'] as const;
export type NomeDePreset = (typeof NOMES_DE_PRESET)[number];

/** Quando a configuração não bate com nenhum preset. */
export type PresetSelecionado = NomeDePreset | 'personalizado';

export const ROTULOS_DE_PRESET: Record<PresetSelecionado, string> = {
  discreto: 'Discreto',
  padrao: 'Padrão',
  urgente: 'Urgente',
  personalizado: 'Personalizado',
};

export const DESCRICOES_DE_PRESET: Record<PresetSelecionado, string> = {
  discreto: 'Um bipe curto e baixo, timbre suave. Para sala compartilhada.',
  padrao: 'Volume e repetição crescentes conforme a severidade.',
  urgente: 'Mais alto, mais bipes e timbre cortante. Para portaria e pátio.',
  personalizado: 'Valores ajustados à mão, fora dos três presets.',
};

/**
 * Presets. O `padrao` é exatamente o default do módulo de som: trocar para ele
 * desfaz qualquer ajuste manual.
 */
export const PRESETS_DE_SOM: Record<NomeDePreset, SoundSettings> = {
  discreto: {
    low: { frequency: 440, duration: 120, volume: 0.1, beeps: 1, interval: 0, tone: 'sine' },
    medium: { frequency: 494, duration: 140, volume: 0.15, beeps: 1, interval: 0, tone: 'sine' },
    high: { frequency: 554, duration: 160, volume: 0.22, beeps: 2, interval: 220, tone: 'sine' },
    critical: {
      frequency: 622,
      duration: 180,
      volume: 0.32,
      beeps: 2,
      interval: 200,
      tone: 'triangle',
    },
  },
  padrao: {
    low: { frequency: 440, duration: 150, volume: 0.2, beeps: 1, interval: 0, tone: 'sine' },
    medium: { frequency: 520, duration: 200, volume: 0.3, beeps: 2, interval: 150, tone: 'sine' },
    high: { frequency: 660, duration: 250, volume: 0.5, beeps: 3, interval: 200, tone: 'triangle' },
    critical: {
      frequency: 880,
      duration: 300,
      volume: 0.7,
      beeps: 4,
      interval: 250,
      tone: 'square',
    },
  },
  urgente: {
    low: { frequency: 523, duration: 180, volume: 0.35, beeps: 2, interval: 140, tone: 'triangle' },
    medium: {
      frequency: 659,
      duration: 220,
      volume: 0.55,
      beeps: 3,
      interval: 130,
      tone: 'square',
    },
    high: { frequency: 784, duration: 260, volume: 0.8, beeps: 4, interval: 120, tone: 'square' },
    critical: {
      frequency: 988,
      duration: 320,
      volume: 1,
      beeps: 6,
      interval: 110,
      tone: 'sawtooth',
    },
  },
};

const SEVERIDADES: readonly AlertSeverity[] = ['low', 'medium', 'high', 'critical'];
const CAMPOS: readonly (keyof SoundConfig)[] = [
  'frequency',
  'duration',
  'volume',
  'beeps',
  'interval',
  'tone',
];

function configIgual(a: SoundConfig, b: SoundConfig): boolean {
  return CAMPOS.every((campo) => a[campo] === b[campo]);
}

function settingsIgual(a: SoundSettings, b: SoundSettings): boolean {
  return SEVERIDADES.every((s) => configIgual(a[s], b[s]));
}

/**
 * Qual preset a configuração atual representa. `personalizado` quando não bate
 * com nenhum — a tela precisa dizer isso em vez de marcar um preset errado.
 */
export function presetDaConfiguracao(settings: SoundSettings): PresetSelecionado {
  for (const nome of NOMES_DE_PRESET) {
    if (settingsIgual(settings, PRESETS_DE_SOM[nome])) return nome;
  }
  return 'personalizado';
}

/** Cópia do preset, para o chamador poder ajustar sem mexer na constante. */
export function configuracaoDoPreset(nome: NomeDePreset): SoundSettings {
  const base = PRESETS_DE_SOM[nome];
  return {
    low: { ...base.low },
    medium: { ...base.medium },
    high: { ...base.high },
    critical: { ...base.critical },
  };
}

export function ehNomeDePreset(valor: unknown): valor is NomeDePreset {
  return typeof valor === 'string' && (NOMES_DE_PRESET as readonly string[]).includes(valor);
}
