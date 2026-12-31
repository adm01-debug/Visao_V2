import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  toast: vi.fn(),
  rpc: vi.fn(),
  insert: vi.fn(),
  arquivados: [] as unknown[],
}));

vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: h.toast }) }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'eu' } }) }));
vi.mock('@/integrations/supabase/client', () => {
  const lista = {
    select: () => lista,
    order: () => lista,
    limit: () => lista,
    insert: h.insert,
    then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok),
  };
  return {
    supabase: {
      from: () => lista,
      rpc: h.rpc,
      auth: { getUser: async () => ({ data: { user: { id: 'eu' } } }) },
    },
  };
});

import { useLicensePlateData, type VeiculoArquivado } from '../useLicensePlateData';
import { VeiculosArquivados } from '../VeiculosArquivados';

const veiculo: VeiculoArquivado = {
  id: 'v1',
  plate: 'ABC1D23',
  owner_name: 'Ana',
  arquivado_em: '2026-12-31T12:00:00Z',
  arquivado_por: 'Rui',
  motivo: 'vendido',
  dono: 'outro',
  dono_nome: 'Loja',
};

beforeEach(() => {
  vi.clearAllMocks();
  h.arquivados = [veiculo];
  h.rpc.mockImplementation(async (nome: string) =>
    nome === 'listar_veiculos_arquivados'
      ? { data: h.arquivados, error: null }
      : { data: true, error: null }
  );
});

describe('veículos arquivados', () => {
  it('lista e traz de volta', async () => {
    const volta = vi.fn(async () => undefined);
    render(
      <VeiculosArquivados
        veiculos={[veiculo]}
        erro={false}
        onRecarregar={vi.fn()}
        onTrazerDeVolta={volta}
      />
    );
    expect(screen.getByText(/de Loja/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Trazer de volta ABC1D23' }));
    expect(volta).toHaveBeenCalledWith('v1');
  });

  it('chama a função do banco e avisa quando ela não devolve o veículo', async () => {
    const { result } = renderHook(() => useLicensePlateData());
    await waitFor(() => expect(result.current.arquivados).toHaveLength(1));
    await act(() => result.current.handleRestoreVehicle('v1'));
    expect(h.rpc).toHaveBeenCalledWith('desarquivar_cadastro', {
      _tabela: 'registered_plates',
      _id: 'v1',
    });
    expect(h.toast).toHaveBeenLastCalledWith({ title: 'Veículo de volta ao cadastro' });

    h.rpc.mockResolvedValueOnce({ data: false, error: null });
    await act(() => result.current.handleRestoreVehicle('v1'));
    expect(h.toast).toHaveBeenLastCalledWith(expect.objectContaining({ variant: 'destructive' }));
  });

  it.each([
    [[veiculo], 'Este veículo está arquivado'],
    [[], 'Esta placa já foi cadastrada'],
  ])('placa repetida explica o motivo', async (arquivados, titulo) => {
    h.arquivados = arquivados;
    h.insert.mockResolvedValue({ error: { code: '23505' } });
    const { result } = renderHook(() => useLicensePlateData());
    act(() => result.current.setFormData((f) => ({ ...f, plate: 'abc-1d23' })));
    await act(() => result.current.handleSaveVehicle());
    expect(h.toast).toHaveBeenLastCalledWith(expect.objectContaining({ title: titulo }));
  });

  it('banco sem a função não vira erro na tela', async () => {
    h.rpc.mockResolvedValue({ data: null, error: { code: 'PGRST202' } });
    const { result } = renderHook(() => useLicensePlateData());
    await waitFor(() => expect(h.rpc).toHaveBeenCalled());
    await act(async () => undefined);
    expect(result.current.erroArquivados).toBe(false);
  });
});
