import { describe, expect, it } from 'vitest';
import { explicarArquivados, type LoteArquivado } from '@/lib/arquivados';

const lote = (extra: Partial<LoteArquivado> = {}): LoteArquivado => ({
  tabela: 'alerts',
  quantidade: 3,
  arquivado_em: new Date(2026, 11, 29, 8, 30).toISOString(),
  arquivado_por: 'Bia',
  motivo: 'fim dos testes',
  ...extra,
});

describe('explicarArquivados', () => {
  it('não diz nada quando não há arquivados', () => {
    expect(explicarArquivados([])).toBeNull();
  });

  it('diz quantos, quando, por quem e por quê', () => {
    expect(explicarArquivados([lote()])).toBe(
      'Fora destes números, por estarem arquivados: 3 alertas. ' +
        '3 alertas em 29/12/2026 08:30 por Bia (fim dos testes).'
    );
  });

  it('soma por tipo e resume o que passa de três vezes', () => {
    const um = lote({ quantidade: 1, motivo: null });
    const texto = explicarArquivados([um, um, um, um, lote({ tabela: 'recognition_logs' })]);
    expect(texto).toContain('arquivados: 4 alertas, 3 reconhecimentos. ');
    expect(texto).toContain('1 alerta em 29/12/2026 08:30 por Bia; ');
    expect(texto).toMatch(/; e mais 2 vezes\.$/);
  });
});
