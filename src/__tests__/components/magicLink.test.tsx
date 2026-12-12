/**
 * Login por "link mágico" (magic link) — N-126 do inventário.
 *
 * O botão existe na aba "Entrar": valida o e-mail, pede o link com
 * `shouldCreateUser: false` (quem não tem conta não ganha conta por engano) e
 * manda o retorno para `/auth/callback`, que troca o `code` por sessão.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const signInWithOtp = vi.fn();
const exchangeCodeForSession = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      signInWithOtp: (...a: unknown[]) => signInWithOtp(...a),
      exchangeCodeForSession: (...a: unknown[]) => exchangeCodeForSession(...a),
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      mfa: { getAuthenticatorAssuranceLevel: async () => ({ data: null }) },
    },
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    signIn: vi.fn(),
    signUp: vi.fn(),
    user: null,
    loading: false,
  }),
}));

vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));
vi.mock('@/components/OAuthButtons', () => ({ OAuthButtons: () => null }));

import Auth from '@/pages/Auth';

function renderAuth() {
  return render(
    <MemoryRouter>
      <Auth />
    </MemoryRouter>
  );
}

describe('Auth — link mágico', () => {
  beforeEach(() => {
    signInWithOtp.mockReset();
    exchangeCodeForSession.mockReset();
  });

  it('o botão existe na aba de login', () => {
    renderAuth();
    expect(screen.getByRole('button', { name: /link mágico/i })).toBeInTheDocument();
  });

  it('pede o link sem criar conta nova e volta para /auth/callback', async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    renderAuth();
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'operador@empresa.com' },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /link mágico/i }));
    });
    await waitFor(() => expect(signInWithOtp).toHaveBeenCalledTimes(1));
    const arg = signInWithOtp.mock.calls[0][0];
    expect(arg.email).toBe('operador@empresa.com');
    expect(arg.options.shouldCreateUser).toBe(false);
    expect(arg.options.emailRedirectTo).toBe(`${window.location.origin}/auth/callback`);
  });

  it('e-mail vazio não chama o Supabase', async () => {
    renderAuth();
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /link mágico/i }));
    });
    expect(signInWithOtp).not.toHaveBeenCalled();
  });
});
