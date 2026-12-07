import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const { insert, useAuthMock } = vi.hoisted(() => ({
  insert: vi.fn(),
  useAuthMock: vi.fn(),
}));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from: vi.fn(() => ({ insert })) },
}));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: useAuthMock }));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { FeedbackWidget } from '../FeedbackWidget';

function montar() {
  return render(
    <MemoryRouter initialEntries={['/cameras']}>
      <FeedbackWidget />
    </MemoryRouter>
  );
}

describe('FeedbackWidget', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    insert.mockResolvedValue({ error: null });
    useAuthMock.mockReturnValue({ user: { id: 'u1' } });
  });

  it('não aparece sem usuário logado', () => {
    useAuthMock.mockReturnValue({ user: null });
    montar();
    expect(screen.queryByLabelText('Enviar feedback')).not.toBeInTheDocument();
  });

  it('grava o feedback com a página de origem e tipo', async () => {
    montar();
    fireEvent.click(screen.getByLabelText('Enviar feedback'));
    fireEvent.click(screen.getByRole('button', { name: 'Problema' }));
    fireEvent.change(screen.getByLabelText('Mensagem do feedback'), {
      target: { value: 'A câmera 3 caiu' },
    });
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Enviar/ }));

    await waitFor(() =>
      expect(insert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'u1',
          tipo: 'bug',
          mensagem: 'A câmera 3 caiu',
          pagina: '/cameras',
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('mantém o texto e avisa quando o banco recusa', async () => {
    insert.mockResolvedValue({ error: { message: 'rls' } });
    montar();
    fireEvent.click(screen.getByLabelText('Enviar feedback'));
    fireEvent.change(screen.getByLabelText('Mensagem do feedback'), {
      target: { value: 'algo' },
    });
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Enviar/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível enviar');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('não envia mensagem vazia', () => {
    montar();
    fireEvent.click(screen.getByLabelText('Enviar feedback'));
    const enviar = within(screen.getByRole('dialog')).getByRole('button', { name: /Enviar/ });
    expect(enviar).toBeDisabled();
    fireEvent.click(enviar);
    expect(insert).not.toHaveBeenCalled();
  });
});
