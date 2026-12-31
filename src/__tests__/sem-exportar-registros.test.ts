import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Regra do dono (E116): rosto, placa, análise e jornada não saem do sistema. As funções de exportar
 * continuam no código, sem botão que as chame.
 */
const RAIZ = join(process.cwd(), 'src');

/** Onde as funções moram. */
const DEFINICOES = [
  'src/lib/exportUtils.ts',
  'src/components/recognition-logs/useRecognitionData.ts',
  'src/components/journey/useJourneyData.ts',
];

/** Execuções de teste de regra: não são registro de pessoa. */
const FORA_DA_REGRA = ['src/pages/TestModePage.tsx'];

const ehTeste = (caminho: string) =>
  /(^|[\\/])__tests__[\\/]/.test(caminho) ||
  /(^|[\\/])test[\\/]/.test(caminho) ||
  /\.test\.tsx?$/.test(caminho);

/**
 * Toda a árvore, não só `pages`: os botões de exportar do NVR e do painel moram em componentes.
 */
const telas = readdirSync(RAIZ, { recursive: true, encoding: 'utf8' })
  .filter((nome) => /\.tsx?$/.test(nome) && !ehTeste(nome))
  .map((nome) => join(RAIZ, nome))
  .filter((c) => !DEFINICOES.includes(relative(process.cwd(), c).split('\\').join('/')))
  .filter((c) => !FORA_DA_REGRA.includes(relative(process.cwd(), c).split('\\').join('/')));

describe('nenhuma tela exporta registro', () => {
  it.each([
    ['planilha ou PDF de lista', /\bexportTo(CSV|PDF|XLSX)\s*\(|\bexport(Alerts|Cameras)\s*\(/],
    ['arquivo CSV montado na tela', /['"`]text\/csv/],
    ['registros de reconhecimento', /\buseRecognitionExport\b|\bhandleExport(CSV|PDF)\b/],
    ['relatório de jornada', /\bexportPDF\b/],
  ])('%s', (_o_que, padrao) => {
    const quem = telas.filter((c) => padrao.test(readFileSync(c, 'utf8')));
    expect(quem.map((c) => relative(process.cwd(), c))).toEqual([]);
  });

  it('as funções de exportar continuam no código', () => {
    const fonte = readFileSync(join(process.cwd(), 'src/lib/exportUtils.ts'), 'utf8');
    for (const nome of ['exportToCSV', 'exportToPDF', 'exportToXLSX']) {
      expect(fonte, `${nome} sumiu: a regra manda guardar, não apagar`).toContain(nome);
    }
    expect(DEFINICOES.length).toBeGreaterThan(0);
  });
});
