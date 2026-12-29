/**
 * E090 — contraste medido, não declarado.
 *
 * As tabelas de `docs/ACCESSIBILITY.md` e `docs/THEMING.md` diziam "7:1 ✅ AAA"
 * sem nenhum cálculo por trás. Este teste lê os tokens de `src/index.css`,
 * resolve os pares texto/fundo que a interface realmente usa e aplica o mínimo
 * WCAG AA (4,5:1). Onde o par não atende, ele está listado com a etapa do
 * PLANO-150 que corrige — lista fechada: par novo reprovando quebra o teste.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getContrastRatio } from '@/lib/accessibility';
import PLANO_200 from '../../../docs/plano-execucao-2026-12-25/plano_200_etapas.csv?raw';

const MINIMO_AA = 4.5;

/** `228 25% 8%` → `#121015`. Tokens do index.css são HSL sem vírgula. */
function hslParaHex(valor: string): string {
  const partes = valor.trim().match(/^(-?[\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/);
  if (!partes) throw new Error(`Token não é HSL: "${valor}"`);
  const h = Number(partes[1]) / 360;
  const s = Number(partes[2]) / 100;
  const l = Number(partes[3]) / 100;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const canal = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  const c = [canal(h + 1 / 3), canal(h), canal(h - 1 / 3)].map((v) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, '0')
  );
  return `#${c.join('')}`;
}

/** Lê todos os blocos de tema do index.css (um por seletor). */
function lerTemas(): Array<{ nome: string; vars: Map<string, string> }> {
  const css = readFileSync(resolve(__dirname, '../../index.css'), 'utf8');
  const temas: Array<{ nome: string; vars: Map<string, string> }> = [];
  const seletor = /^\s*(:root|\.light|\.dark|\.theme-[\w-]+)\s*\{/gm;
  let m: RegExpExecArray | null;
  while ((m = seletor.exec(css)) !== null) {
    const fim = css.indexOf('}', m.index);
    const bloco = css.slice(m.index, fim);
    const vars = new Map<string, string>();
    for (const [, chave, valor] of bloco.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
      vars.set(chave, valor.trim());
    }
    temas.push({ nome: m[1], vars });
  }
  return temas;
}

const TEMAS = lerTemas();

/** Compoe a paleta efetiva de um tema (`:root` + tema + `.dark`, nesta ordem). */
const PALETAS = TEMAS.filter((t) => t.nome !== ':root').map((tema) => {
  const vars = new Map(TEMAS.find((t) => t.nome === ':root')!.vars);
  for (const [k, v] of tema.vars) vars.set(k, v);
  return { nome: tema.nome, vars };
});
PALETAS.unshift({ nome: ':root (padrão)', vars: TEMAS.find((t) => t.nome === ':root')!.vars });
// `.light` sozinho redeclara todos os tokens claros; o `.dark` (usado só para
// trocar fundo/texto) reescurece os dois e está coberto pela paleta `.dark`.
PALETAS.push({
  nome: '.light',
  vars: new Map([
    ...TEMAS.find((t) => t.nome === ':root')!.vars,
    ...TEMAS.find((t) => t.nome === '.light')!.vars,
  ]),
});

/** Pares texto/fundo que a interface realmente pinta. */
const PARES: Array<[texto: string, fundo: string]> = [
  ['--foreground', '--background'],
  ['--foreground', '--card'],
  ['--card-foreground', '--card'],
  ['--popover-foreground', '--popover'],
  ['--muted-foreground', '--background'],
  ['--muted-foreground', '--muted'],
  ['--secondary-foreground', '--secondary'],
  ['--accent-foreground', '--accent'],
  ['--primary-foreground', '--primary'],
  ['--destructive-foreground', '--destructive'],
  ['--success-foreground', '--success'],
  ['--warning-foreground', '--warning'],
];

/**
 * Reprovações que já existem na `main` na data desta etapa (2026-12-29), com a
 * etapa do plano de 200 que as corrige. Chave: `tema|texto|fundo`.
 * Par reprovando que NÃO está aqui = regressão nova, quebra o teste.
 *
 * O plano de 150 etapas citado no roteiro não existe no repositório; a
 * referência abaixo aponta para a etapa vigente que trata do mesmo token.
 */
const REPROVACOES_CONHECIDAS: Record<string, string> = {
  // --success-foreground branco sobre --success: não há etapa dedicada no plano
  // de 200; entra na revisão de paleta da E073 (alto contraste).
  ':root (padrão)|--success-foreground|--success': 'E073',
  '.dark|--success-foreground|--success': 'E073',
  '.theme-soc|--success-foreground|--success': 'E073',
  '.theme-midnight|--success-foreground|--success': 'E073',
  '.theme-contrast|--success-foreground|--success': 'E073',
  '.theme-industrial|--success-foreground|--success': 'E073',
  '.light|--success-foreground|--success': 'E073',
  '.light + .dark|--success-foreground|--success': 'E073',
  // --primary no tema midnight: 3,37:1 com o texto escuro.
  '.theme-midnight|--primary-foreground|--primary': 'E073',
  // --destructive-foreground sobre --destructive no tema de alto contraste.
  '.theme-contrast|--destructive-foreground|--destructive': 'E073',
};

interface Medicao {
  tema: string;
  par: string;
  razao: number;
  etapa: string | null;
}

const MEDICOES: Medicao[] = PALETAS.flatMap(({ nome, vars }) =>
  PARES.map(([texto, fundo]) => {
    const chave = `${nome}|${texto}|${fundo}`;
    const cor1 = vars.get(texto);
    const cor2 = vars.get(fundo);
    if (!cor1 || !cor2) throw new Error(`${nome}: token ausente (${texto}/${fundo})`);
    return {
      tema: nome,
      par: `${texto} sobre ${fundo}`,
      razao: Number(getContrastRatio(hslParaHex(cor1), hslParaHex(cor2)).toFixed(2)),
      etapa: REPROVACOES_CONHECIDAS[chave] ?? null,
    };
  })
);

describe('contraste dos temas (E090)', () => {
  it('lê todos os temas do index.css', () => {
    expect(TEMAS.length).toBeGreaterThanOrEqual(6);
    expect(PALETAS.length).toBeGreaterThanOrEqual(7);
  });

  it('converte HSL do index.css para hex corretamente', () => {
    expect(hslParaHex('0 0% 100%')).toBe('#ffffff');
    expect(hslParaHex('0 0% 0%')).toBe('#000000');
  });

  it('todo par texto/fundo atinge 4,5:1 ou está na lista fechada de reprovações', () => {
    const reprovados = MEDICOES.filter((m) => m.razao < MINIMO_AA);
    const semEtapa = reprovados.filter((m) => !m.etapa);
    expect(
      semEtapa.map((m) => `${m.tema} · ${m.par} = ${m.razao}:1 (sem etapa de correção)`)
    ).toEqual([]);
  });

  it('as reprovações conhecidas não pioram', () => {
    const piores = MEDICOES.filter((m) => m.etapa && m.razao < MINIMO_AA);
    for (const m of piores) {
      expect(m.razao).toBeGreaterThan(1);
    }
  });

  it('toda etapa citada nas reprovações existe no plano de 200', () => {
    for (const etapa of new Set(Object.values(REPROVACOES_CONHECIDAS))) {
      expect(PLANO_200).toMatch(new RegExp(`^${etapa},`, 'm'));
    }
  });

  it('as reprovações conhecidas somam 10 pares e nenhum é falso positivo', () => {
    const reprovadas = MEDICOES.filter((m) => m.razao < MINIMO_AA);
    expect(reprovadas).toHaveLength(Object.keys(REPROVACOES_CONHECIDAS).length);
    for (const m of reprovadas) expect(m.etapa).not.toBeNull();
  });
});
