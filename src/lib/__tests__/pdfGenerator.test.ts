import { beforeEach, describe, expect, it, vi } from 'vitest';

const save = vi.fn();
const addImage = vi.fn();
const text = vi.fn();
const splitTextToSize = vi.fn((value: string) => [`linha:${value}`]);

vi.mock('jspdf', () => ({
  default: class {
    constructor() {
      Object.assign(this, {
        internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 } },
        setDrawColor: vi.fn(),
        setLineWidth: vi.fn(),
        line: vi.fn(),
        roundedRect: vi.fn(),
        getNumberOfPages: vi.fn(() => 1),
        setPage: vi.fn(),
        setFillColor: vi.fn(),
        rect: vi.fn(),
        setTextColor: vi.fn(),
        setFontSize: vi.fn(),
        setFont: vi.fn(),
        splitTextToSize,
        text,
        addPage: vi.fn(),
        getTextWidth: vi.fn(() => 10),
        save,
        addImage,
      });
    }
  },
}));

vi.mock('html2canvas', () => ({
  default: vi.fn(async () => ({
    height: 100,
    width: 200,
    toDataURL: () => 'data:image/png;base64,AAA',
  })),
}));

import { downloadPDF, generatePDFReport, type ReportData } from '../pdfGenerator';

const base: ReportData = {
  title: 'Relatório de testes',
  subtitle: 'Câmeras da portaria',
  dateRange: { start: new Date('2026-12-01T00:00:00Z'), end: new Date('2026-12-02T00:00:00Z') },
  generatedAt: new Date('2026-12-02T12:00:00Z'),
  sections: [],
};

beforeEach(() => {
  save.mockClear();
  addImage.mockClear();
  text.mockClear();
  splitTextToSize.mockClear();
});

describe('pdfGenerator', () => {
  it('gera PDF com todas as seções suportadas', async () => {
    const doc = await generatePDFReport({
      ...base,
      sections: [
        {
          title: 'Resumo',
          type: 'summary',
          data: [
            { label: 'Total', value: 10 },
            { label: 'Críticos', value: 2 },
          ],
        },
        { title: 'Detalhes', type: 'text', data: 'Nenhuma anomalia registrada.' },
        {
          title: 'Tabela',
          type: 'table',
          data: {
            headers: ['Câmera', 'Eventos'],
            rows: [
              ['Portaria', 4],
              ['Pátio', 6],
            ],
          },
        },
        { title: 'Gráfico', type: 'chart', data: { labels: ['a'], values: [1] } },
      ],
    });

    expect(doc).toBeTruthy();
    const textos = text.mock.calls.map((c) => c[0]);
    expect(textos).toContain('Relatório de testes');
    expect(textos).toContain('Câmeras da portaria');
    expect(textos).toContain('Resumo');
    expect(textos).toContain('Detalhes');
    expect(splitTextToSize).toHaveBeenCalledWith(
      'Nenhuma anomalia registrada.',
      expect.any(Number)
    );
    expect(textos).toContainEqual(['linha:Nenhuma anomalia registrada.']);
    expect(textos).toContain('Portaria');
    expect(textos).toContain('Pátio');
    expect(text.mock.calls.length).toBeGreaterThan(6);
  });

  it('não quebra quando a seção de tabela vem vazia', async () => {
    const doc = await generatePDFReport({
      ...base,
      sections: [{ title: 'Vazia', type: 'table', data: { headers: ['A', 'B'], rows: [] } }],
    });
    expect(doc).toBeTruthy();
    expect(text.mock.calls.map((c) => c[0])).toContain('Vazia');
  });

  it('downloadPDF nomeia o arquivo com a data do dia', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-06T10:00:00Z'));
    const doc = { save } as never;
    downloadPDF(doc, 'relatorio-cameras');
    expect(save).toHaveBeenCalledWith('relatorio-cameras_2026-12-06.pdf');
    vi.useRealTimers();
  });
});
