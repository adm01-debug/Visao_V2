import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const listFactors = vi.fn();
const unenroll = vi.fn();
const enroll = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      mfa: {
        listFactors: (...a: unknown[]) => listFactors(...a),
        unenroll: (...a: unknown[]) => unenroll(...a),
        enroll: (...a: unknown[]) => enroll(...a),
        challengeAndVerify: vi.fn(),
      },
    },
  },
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { SecurityMFAPanel } from '../SecurityMFAPanel';

function fator(id: string, nome: string, status = 'verified') {
  return {
    id,
    friendly_name: nome,
    status,
    created_at: '2026-12-01T10:00:00Z',
    last_challenged_at: '2026-12-20T10:00:00Z',
  };
}

describe('SecurityMFAPanel (E028)', () => {
  beforeEach(() => {
    listFactors.mockReset();
    unenroll.mockReset();
    enroll.mockReset();
  });

  it('conta sem fator mostra que o MFA nao esta ativado', async () => {
    listFactors.mockResolvedValue({ data: { all: [], totp: [] }, error: null });
    render(<SecurityMFAPanel />);
    expect(await screen.findByText(/O MFA nao est.{0,3}ativado/i)).toBeInTheDocument();
  });

  it('conta ja ativa lista o fator verificado em vez de dizer que nao esta ativado', async () => {
    listFactors.mockResolvedValue({
      data: { all: [fator('f1', 'Celular pessoal')], totp: [fator('f1', 'Celular pessoal')] },
      error: null,
    });
    render(<SecurityMFAPanel />);
    expect(await screen.findByText('Celular pessoal')).toBeInTheDocument();
    expect(screen.queryByText(/O MFA nao est.{0,3}ativado/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Ultimo uso/)).toBeInTheDocument();
  });

  it('com dois fatores lista os dois e permite remover um com confirmacao', async () => {
    const dois = [fator('f1', 'Celular pessoal'), fator('f2', 'Tablet escritorio')];
    listFactors.mockResolvedValue({ data: { all: dois, totp: dois }, error: null });
    unenroll.mockResolvedValue({ data: {}, error: null });
    render(<SecurityMFAPanel />);

    expect(await screen.findByText('Celular pessoal')).toBeInTheDocument();
    expect(screen.getByText('Tablet escritorio')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Remover/ })).toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Remover Tablet escritorio' }));
    expect(unenroll).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /Confirmar remocao/i }));
    await waitFor(() => expect(unenroll).toHaveBeenCalledWith({ factorId: 'f2' }));
  });

  it('descarta fator nao verificado deixado por cadastro interrompido', async () => {
    const pendente = fator('f9', 'Sem terminar', 'unverified');
    listFactors.mockResolvedValue({ data: { all: [pendente], totp: [pendente] }, error: null });
    unenroll.mockResolvedValue({ data: {}, error: null });
    render(<SecurityMFAPanel />);
    await waitFor(() => expect(unenroll).toHaveBeenCalledWith({ factorId: 'f9' }));
    expect(await screen.findByText(/O MFA nao est.{0,3}ativado/i)).toBeInTheDocument();
  });
});
