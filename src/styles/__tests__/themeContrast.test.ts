import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Todos os temas vivem num único index.css em classes (`.theme-x { ... }`).
 * O E2E de acessibilidade roda em um tema só, então este teste garante o
 * mínimo AA de 4,5:1 para *todos* os temas, sobre --card, --muted e --background.
 */
const css = readFileSync(resolve(__dirname, '../../index.css'), 'utf8');

const AA = 4.5;
const TOKENS_EXIGIDOS = ['card', 'muted', 'background'] as const;

type Hsl = [number, number, number];

function tokensDe(seletor: string): Record<string, Hsl> {
  const escaped = seletor.replace(/[.[\]{}()*+?^$|\\]/g, '\\$&');
  const bloco = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css);
  if (!bloco) throw new Error(`Tema não encontrado no index.css: ${seletor}`);
  const tokens: Record<string, Hsl> = {};
  for (const m of bloco[1].matchAll(/--([\w-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/g)) {
    tokens[m[1]] = [Number(m[2]), Number(m[3]), Number(m[4])];
  }
  return tokens;
}

function hslParaRgb([h, s, l]: Hsl): [number, number, number] {
  const ss = s / 100;
  const ll = l / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ll - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return [r + m, g + m, b + m];
}

function luminancia(hsl: Hsl): number {
  const [r, g, b] = hslParaRgb(hsl).map((v) =>
    v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: Hsl, b: Hsl): number {
  const [alto, baixo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (alto + 0.05) / (baixo + 0.05);
}

// :root e .light têm os mesmos tokens; `.theme-x` sobrescreve só alguns.
const TEMAS: Array<[string, string]> = [
  ['padrão (escuro)', ':root'],
  ['claro', '.light'],
  ['soc', '.theme-soc'],
  ['midnight', '.theme-midnight'],
  ['contrast', '.theme-contrast'],
  ['industrial', '.theme-industrial'],
];

describe('contraste mínimo AA dos temas', () => {
  it('index.css declara os 6 temas esperados', () => {
    for (const [, seletor] of TEMAS) expect(() => tokensDe(seletor)).not.toThrow();
  });

  it.each(TEMAS)(
    '%s: --muted-foreground tem 4,5:1 ou mais sobre todas as superfícies',
    (_nome, seletor) => {
      const t = tokensDe(seletor);
      const fg = t['muted-foreground'];
      expect(fg, `${seletor} sem --muted-foreground`).toBeDefined();

      for (const superficie of TOKENS_EXIGIDOS) {
        // .light não redefine --muted-foreground/--card do :root; herda o :root.
        const cor = t[superficie] ?? tokensDe(':root')[superficie];
        const razao = contraste(fg, cor);
        expect(
          razao,
          `${seletor}: --muted-foreground ${fg.join(' ')} sobre --${superficie} ${cor.join(' ')} = ${razao.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(AA);
      }
    }
  );

  it.each(TEMAS)(
    '%s: --destructive-soft é legível sobre --card e sobre o tint /10',
    (_nome, seletor) => {
      const t = tokensDe(seletor);
      const fg = t['destructive-soft'];
      const card = t['card'] ?? tokensDe(':root')['card'];
      if (!fg) return; // tema que não redefine herda o :root, já coberto acima

      // bg-destructive/10 compõe 10% da cor de origem sobre o card.
      const tint: Hsl = [0, 1, 2].map((i) => card[i] + (fg[i] - card[i]) * 0.1) as Hsl;
      for (const [rotulo, cor] of [
        ['--card', card],
        ['tint /10', tint],
      ] as const) {
        const razao = contraste(fg, cor);
        expect(
          razao,
          `${seletor}: --destructive-soft sobre ${rotulo} = ${razao.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(AA);
      }
    }
  );
});
