import { describe, expect, it } from 'vitest';

import { celulaSpreadsheetMl, montarSpreadsheetMl } from '../exportUtils';

describe('exportUtils - SpreadsheetML (XLSX)', () => {
  it('marca numero como Number e texto como String', () => {
    expect(celulaSpreadsheetMl(42)).toBe('<Cell><Data ss:Type="Number">42</Data></Cell>');
    expect(celulaSpreadsheetMl('Portaria')).toBe(
      '<Cell><Data ss:Type="String">Portaria</Data></Cell>'
    );
  });

  it('trata nulo e indefinido como celula vazia', () => {
    expect(celulaSpreadsheetMl(null)).toBe('<Cell><Data ss:Type="String"></Data></Cell>');
    expect(celulaSpreadsheetMl(undefined)).toBe('<Cell><Data ss:Type="String"></Data></Cell>');
  });

  it('escapa markup digitado pelo usuario, sem executar', () => {
    const saida = montarSpreadsheetMl(
      [{ camera: '<img src=x onerror=alert(1)>', eventos: 3 }],
      'Relatório',
      [
        { key: 'camera', label: 'Câmera' },
        { key: 'eventos', label: 'Eventos' },
      ]
    );
    expect(saida).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(saida).not.toContain('<img');
  });

  it('monta cabecalho, linhas e nome da aba', () => {
    const xml = montarSpreadsheetMl(
      [
        { data: '01/12', alertas: 4 },
        { data: '02/12', alertas: 6 },
      ],
      'Analytics',
      [
        { key: 'data', label: 'Data' },
        { key: 'alertas', label: 'Alertas' },
      ]
    );
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<Worksheet ss:Name="Analytics">');
    expect(xml.match(/<Row>/g)).toHaveLength(3);
    expect(xml).toContain('>Data<');
    expect(xml).toContain('>Alertas<');
  });

  it('devolve string vazia quando nao ha linhas', () => {
    expect(montarSpreadsheetMl([], 'Vazio')).toBe('');
  });
});
