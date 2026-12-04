/**
 * O botão de simular eventos ficava na barra do dashboard SEM NENHUM gate e
 * gravava em `public.alerts` sem `is_test`: qualquer usuário podia, com um
 * clique, inserir alerta inventado no histórico de produção, indistinguível de
 * alerta real (a tabela tem 57.462 linhas).
 *
 * Estes testes travam as duas regressões: só simula com o modo de teste ligado,
 * e o que entra vai marcado como sombra.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TooltipProvider } from '@/components/ui/tooltip';

const insert = vi.fn();
const toastError = vi.fn();
const toastSuccess = vi.fn();
let modoTesteAtivo = false;

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: () => ({ insert: (...a: unknown[]) => insert(...a) }) },
}));
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'u1' }, loading: false }),
}));
vi.mock('@/hooks/useTestMode', () => ({
  useTestMode: () => ({ isActive: modoTesteAtivo, activeSession: null, isLoading: false }),
}));
vi.mock('sonner', () => ({
  toast: {
    error: (...a: unknown[]) => toastError(...a),
    success: (...a: unknown[]) => toastSuccess(...a),
  },
}));

import { EventSimulator } from '@/components/dashboard/EventSimulator';

const CAMERAS = [{ id: 'cam-1', name: 'Portaria' }];

function montar(cameras = CAMERAS) {
  return render(
    <TooltipProvider>
      <EventSimulator cameras={cameras} />
    </TooltipProvider>
  );
}

beforeEach(() => {
  insert.mockReset();
  toastError.mockReset();
  toastSuccess.mockReset();
  insert.mockResolvedValue({ error: null });
  modoTesteAtivo = false;
});

describe('EventSimulator', () => {
  it('fora do modo de teste o botão está desabilitado e nada é gravado', async () => {
    modoTesteAtivo = false;
    montar();
    const botao = screen.getByRole('button', { name: 'Simular eventos' });
    expect(botao).toBeDisabled();
    await userEvent.click(botao, { pointerEventsCheck: 0 });
    expect(insert).not.toHaveBeenCalled();
  });

  it('com o modo de teste ligado, grava e TODA linha vai com is_test', async () => {
    modoTesteAtivo = true;
    montar();
    await userEvent.click(screen.getByRole('button', { name: 'Simular eventos' }));

    await waitFor(() => expect(insert).toHaveBeenCalledTimes(1));
    const linhas = insert.mock.calls[0]?.[0] as Array<Record<string, unknown>>;
    expect(linhas.length).toBeGreaterThan(0);
    for (const l of linhas) {
      expect(l.is_test, 'linha simulada sem is_test entraria no histórico real').toBe(true);
      expect(l.user_id).toBe('u1');
      expect(l.camera_id).toBe('cam-1');
    }
    expect(toastSuccess).toHaveBeenCalledWith(expect.stringContaining('marcados como teste'));
  });

  it('sem câmera cadastrada, avisa e não grava', async () => {
    modoTesteAtivo = true;
    montar([]);
    await userEvent.click(screen.getByRole('button', { name: 'Simular eventos' }));
    expect(insert).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(
      expect.stringContaining('Cadastre ao menos uma câmera')
    );
  });
});
