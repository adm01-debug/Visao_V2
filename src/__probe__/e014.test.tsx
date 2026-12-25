import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { categories } from '@/components/sidebar/config/categories';

const hex = (s: string) => Array.from(s, (c) => c.codePointAt(0)!.toString(16)).join(' ');

it('menu sem produtividade nem metas', () => {
  const j = JSON.stringify(categories);
  expect(j).not.toContain('/productivity');
  expect(j).not.toContain('/goals-alerts');
  expect(j).toBe('fim-menu');
});

it('acentos corretos', () => {
  const src = readFileSync('src/components/AlertCard.tsx', 'utf8');
  const linha = src.split('\n').find((l) => l.includes('sobreposto'))!;
  expect(hex(linha.slice(8, 14))).toBe('fim-alertcard');
});
