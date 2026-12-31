import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const h = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { rpc: (...a: unknown[]) => h.rpc(...a) },
}));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));

import { AvisoDeArquivados } from '@/components/arquivados/AvisoDeArquivados';

const DESDE = new Date(2026, 11, 22);
const ATE = new Date(2026, 11, 29);
const abrir = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AvisoDeArquivados tabelas={['alerts']} desde={DESDE} ate={ATE} />
    </QueryClientProvider>
  );

describe('AvisoDeArquivados', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalThis.sessionStorage?.clear();
  });

  it('explica o número no período da tela', async () => {
    h.rpc.mockResolvedValue({
      data: [
        {
          tabela: 'alerts',
          quantidade: 2,
          arquivado_em: ATE.toISOString(),
          arquivado_por: 'Bia',
          motivo: 'teste',
        },
      ],
      error: null,
    });
    abrir();
    expect(await screen.findByRole('note')).toHaveTextContent(
      '2 alertas em 29/12/2026 00:00 por Bia'
    );
    expect(h.rpc).toHaveBeenCalledWith('resumo_arquivados', {
      _tabelas: ['alerts'],
      _desde: DESDE.toISOString(),
      _ate: ATE.toISOString(),
    });
  });

  it('sem arquivados, não ocupa a tela', async () => {
    h.rpc.mockResolvedValue({ data: [], error: null });
    const { container } = abrir();
    await waitFor(() => expect(h.rpc).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('se não deu para conferir, diz isso em vez de calar', async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: 'x' } });
    abrir();
    expect(await screen.findByRole('note')).toHaveTextContent('Não foi possível conferir');
  });

  it('sem a RPC no banco, diz indisponível e não pede nada ao servidor', async () => {
    globalThis.sessionStorage?.setItem('arquivados:rpc-ausente', '1');
    abrir();
    expect(await screen.findByRole('note')).toHaveTextContent('ainda não está disponível');
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it('ao descobrir que a RPC falta, anota para as próximas telas', async () => {
    h.rpc.mockResolvedValue({
      data: null,
      error: { code: 'PGRST202', message: 'Could not find the function' },
    });
    abrir();
    await waitFor(() => expect(h.rpc).toHaveBeenCalled());
    await waitFor(() =>
      expect(globalThis.sessionStorage?.getItem('arquivados:rpc-ausente')).toBe('1')
    );
  });
});
