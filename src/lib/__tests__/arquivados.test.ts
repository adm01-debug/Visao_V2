import { describe, expect, it, vi, beforeEach } from 'vitest';

const rpc = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: (...args: unknown[]) => rpc(...args) },
}));

import { buscarArquivados, explicarArquivados, type LoteArquivado } from '@/lib/arquivados';

beforeEach(() => {
  rpc.mockReset();
  globalThis.sessionStorage?.clear();
});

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

describe('buscarArquivados', () => {
  it('não quebra quando a RPC ainda não existe no ambiente', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: {
        code: 'PGRST202',
        message: 'Could not find the function public.resumo_arquivados',
      },
    });

    await expect(buscarArquivados(['alerts'])).resolves.toEqual([]);
  });

  it('não chama o servidor de novo depois de saber que a RPC falta', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202', message: 'not find' } });
    await buscarArquivados(['alerts']);
    rpc.mockResolvedValue({ data: [{ tabela: 'alerts', quantidade: 9 }], error: null });

    await expect(buscarArquivados(['alerts'])).resolves.toEqual([]);
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('continua propagando erro de verdade', async () => {
    rpc.mockResolvedValue({
      data: null,
      error: { code: '57014', message: 'canceling statement due to statement timeout' },
    });

    await expect(buscarArquivados(['alerts'])).rejects.toBeTruthy();
  });
});
