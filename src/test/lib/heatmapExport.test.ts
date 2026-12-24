import { describe, it, expect } from 'vitest';
import {
  cabecalhosDeZona,
  faixaDaHora,
  linhasDeExportacaoDeZonas,
  nomeDoArquivoDeExportacao,
  type ZonaExportavel,
} from '@/lib/heatmapExport';

function zona(over: Partial<ZonaExportavel> = {}): ZonaExportavel {
  return {
    id: 'z1',
    name: 'Portaria',
    total: 12,
    peak: { hour: 14, count: 5 },
    trend: 'up',
    ...over,
  };
}

describe('faixaDaHora', () => {
  it('formata a hora como faixa de uma hora', () => {
    expect(faixaDaHora(0)).toBe('00:00–01:00');
    expect(faixaDaHora(9)).toBe('09:00–10:00');
    expect(faixaDaHora(14)).toBe('14:00–15:00');
  });

  it('vira a meia-noite em vez de gerar 24:00', () => {
    expect(faixaDaHora(23)).toBe('23:00–00:00');
  });
});

describe('linhasDeExportacaoDeZonas', () => {
  it('exporta uma linha por zona preservando a ordem da tela', () => {
    const linhas = linhasDeExportacaoDeZonas([
      zona({ id: 'a', name: 'Doca', total: 30 }),
      zona({ id: 'b', name: 'Portaria', total: 12 }),
    ]);
    expect(linhas.map((l) => l.zona)).toEqual(['Doca', 'Portaria']);
    expect(linhas.map((l) => l.eventos)).toEqual([30, 12]);
  });

  it('traduz a tendência para rótulo em português', () => {
    expect(linhasDeExportacaoDeZonas([zona({ trend: 'up' })])[0]?.tendencia).toBe('Em alta');
    expect(linhasDeExportacaoDeZonas([zona({ trend: 'down' })])[0]?.tendencia).toBe('Em queda');
    expect(linhasDeExportacaoDeZonas([zona({ trend: 'stable' })])[0]?.tendencia).toBe('Estável');
  });

  it('não inventa hora de pico quando a zona não teve evento', () => {
    const linha = linhasDeExportacaoDeZonas([zona({ total: 0, peak: { hour: 0, count: 0 } })])[0];
    expect(linha?.pico_hora).toBe('—');
    expect(linha?.pico_eventos).toBe(0);
  });

  it('devolve lista vazia sem zonas', () => {
    expect(linhasDeExportacaoDeZonas([])).toEqual([]);
  });

  it('cobre com cabeçalho toda chave produzida', () => {
    const linha = linhasDeExportacaoDeZonas([zona()])[0]!;
    const comCabecalho = cabecalhosDeZona.map((c) => c.key as string);
    expect(Object.keys(linha).sort()).toEqual([...comCabecalho].sort());
  });
});

describe('nomeDoArquivoDeExportacao', () => {
  const hoje = new Date('2026-12-02T10:00:00.000Z');

  it('usa "todas" quando nenhuma câmera está selecionada', () => {
    expect(nomeDoArquivoDeExportacao('24h', '', hoje)).toBe('mapa-de-calor_todas_24h_2026-12-02');
  });

  it('normaliza acento e espaço do nome da câmera', () => {
    expect(nomeDoArquivoDeExportacao('7d', 'Área de Produção', hoje)).toBe(
      'mapa-de-calor_area-de-producao_7d_2026-12-02'
    );
  });

  it('não deixa separador sobrando quando o nome só tem símbolos', () => {
    expect(nomeDoArquivoDeExportacao('1h', '— / —', hoje)).toBe(
      'mapa-de-calor_todas_1h_2026-12-02'
    );
  });
});
