import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

const m = vi.hoisted(() => ({ verifyOtp: vi.fn(), updateUser: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      verifyOtp: m.verifyOtp,
      updateUser: m.updateUser,
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));

import ResetPasswordPage from '../ResetPasswordPage';

const SENHA = 'Camera-Doca-7391';

function abre() {
  render(
    <HelmetProvider>
      <MemoryRouter>
        <ResetPasswordPage />
      </MemoryRouter>
    </HelmetProvider>
  );
}

async function envia() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nova senha'), SENHA);
  await user.type(screen.getByLabelText('Confirmar senha'), SENHA);
  await user.click(screen.getByRole('button', { name: 'Atualizar Senha' }));
}

describe('ResetPasswordPage com convite', () => {
  beforeEach(() => {
    m.verifyOtp.mockReset().mockResolvedValue({ error: null });
    m.updateUser.mockReset().mockResolvedValue({ error: null });
    window.location.hash = '#convite=abc123';
  });
  afterEach(() => {
    window.location.hash = '';
  });

  it('abrir o link não gasta o convite', () => {
    abre();
    expect(screen.getByText('Crie sua senha')).toBeInTheDocument();
    expect(m.verifyOtp).not.toHaveBeenCalled();
  });

  it('usa o convite ao confirmar a senha', async () => {
    abre();
    await envia();
    await waitFor(() =>
      expect(m.updateUser).toHaveBeenCalledWith({
        password: SENHA,
        data: { senha_criada: true },
      })
    );
    expect(m.verifyOtp).toHaveBeenCalledWith({ type: 'invite', token_hash: 'abc123' });
  });

  it('o segundo link entra como troca de senha', async () => {
    window.location.hash = '#convite=def456&tipo=recovery';
    abre();
    expect(screen.getByText('Crie sua senha')).toBeInTheDocument();
    await envia();
    await waitFor(() => expect(m.updateUser).toHaveBeenCalled());
    expect(m.verifyOtp).toHaveBeenCalledWith({ type: 'recovery', token_hash: 'def456' });
  });

  it('convite vencido explica o que fazer e não troca senha de ninguém', async () => {
    m.verifyOtp.mockResolvedValue({ error: { message: 'expired' } });
    abre();
    await envia();
    expect(await screen.findByText(/Peça um novo ao administrador/)).toBeInTheDocument();
    expect(m.updateUser).not.toHaveBeenCalled();
  });

  it('sem convite continua sendo a troca de senha comum', async () => {
    window.location.hash = '';
    abre();
    expect(screen.getByText('Nova Senha')).toBeInTheDocument();
    await envia();
    await waitFor(() => expect(m.updateUser).toHaveBeenCalled());
    expect(m.verifyOtp).not.toHaveBeenCalled();
  });
});
