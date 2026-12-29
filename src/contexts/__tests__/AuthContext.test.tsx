import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, cleanup, screen, waitFor, act } from '@testing-library/react';
import { useEffect } from 'react';

/**
 * E043 (N-375) — AuthContext de verdade: nenhum vi.mock de si mesmo aqui.
 * O que se prova: sessão inicial, evento de login e de saída, a marca de
 * inatividade e o erro de usar o hook fora do provedor.
 */
type Handler = (event: string, session: unknown) => void;
const authMock = vi.hoisted(() => {
  const state = {
    handler: null as Handler | null,
    getSessionResult: { data: { session: null as unknown } },
    unsubscribe: null as null | ReturnType<typeof vi.fn>,
    signOutCalled: 0,
  };
  return state;
});

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      onAuthStateChange: (h: Handler) => {
        authMock.handler = h;
        authMock.unsubscribe = vi.fn();
        return { data: { subscription: { unsubscribe: authMock.unsubscribe } } };
      },
      getSession: async () => authMock.getSessionResult,
      signOut: async () => {
        authMock.signOutCalled += 1;
        return { error: null };
      },
      signInWithPassword: async () => ({ error: null }),
      signUp: async () => ({ error: null }),
    },
  },
}));

import { AuthProvider, useAuth } from '@/contexts/AuthContext';

function usuario(id: string) {
  return { id, email: `${id}@exemplo.com` };
}

let api: ReturnType<typeof useAuth> | null = null;
function Sonda() {
  const auth = useAuth();
  useEffect(() => {
    api = auth;
  });
  return (
    <span data-testid="estado">
      {auth.loading ? 'carregando' : auth.user ? `logado:${auth.user.id}` : 'anonimo'}
    </span>
  );
}

function montar() {
  return render(
    <AuthProvider>
      <Sonda />
    </AuthProvider>
  );
}

beforeEach(() => {
  api = null;
  authMock.handler = null;
  authMock.getSessionResult = { data: { session: null } };
  authMock.signOutCalled = 0;
});
afterEach(() => cleanup());

describe('AuthContext', () => {
  it('sem sessao inicial fica anonimo e sai do carregando', async () => {
    montar();
    await waitFor(() => expect(screen.getByTestId('estado').textContent).toBe('anonimo'));
  });

  it('sessao inicial existente vira usuario logado', async () => {
    authMock.getSessionResult = { data: { session: { user: usuario('u1') } } };
    montar();
    await waitFor(() => expect(screen.getByTestId('estado').textContent).toBe('logado:u1'));
  });

  it('evento de login do supabase atualiza o usuario', async () => {
    montar();
    await waitFor(() => expect(authMock.handler).not.toBeNull());
    await act(async () => {
      authMock.handler!('SIGNED_IN', { user: usuario('u2') });
    });
    await waitFor(() => expect(screen.getByTestId('estado').textContent).toBe('logado:u2'));
  });

  it('evento de saida limpa o usuario', async () => {
    authMock.getSessionResult = { data: { session: { user: usuario('u1') } } };
    montar();
    await waitFor(() => expect(screen.getByTestId('estado').textContent).toBe('logado:u1'));
    await act(async () => {
      authMock.handler!('SIGNED_OUT', null);
    });
    await waitFor(() => expect(screen.getByTestId('estado').textContent).toBe('anonimo'));
  });

  it('signOut("idle") marca idleExpiredAt e chama o supabase', async () => {
    montar();
    await waitFor(() => expect(api).not.toBeNull());
    const antes = Date.now();
    await act(async () => {
      await api!.signOut('idle');
    });
    expect(authMock.signOutCalled).toBe(1);
    expect(api!.idleExpiredAt).toBeGreaterThanOrEqual(antes);
  });

  it('signOut manual nao marca idleExpiredAt', async () => {
    montar();
    await waitFor(() => expect(api).not.toBeNull());
    await act(async () => {
      await api!.signOut();
    });
    expect(api!.idleExpiredAt).toBeNull();
  });

  it('um novo login limpa a marca de inatividade', async () => {
    montar();
    await waitFor(() => expect(api).not.toBeNull());
    await act(async () => {
      await api!.signOut('idle');
    });
    expect(api!.idleExpiredAt).not.toBeNull();
    await act(async () => {
      authMock.handler!('SIGNED_IN', { user: usuario('u3') });
    });
    await waitFor(() => expect(api!.idleExpiredAt).toBeNull());
  });

  it('desmontar cancela a inscricao', async () => {
    const { unmount } = montar();
    await waitFor(() => expect(authMock.unsubscribe).not.toBeNull());
    unmount();
    expect(authMock.unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('useAuth fora do provedor lanca erro explicito', () => {
    const erro = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Sonda />)).toThrow(/within an AuthProvider/);
    erro.mockRestore();
  });
});
