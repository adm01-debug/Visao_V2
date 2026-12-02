/**
 * O papel do usuário era buscado por cada chamador com useState/useEffect
 * próprios: 13 pontos no app, uma consulta nova a `user_roles` por montagem, e
 * a rota protegida travada num skeleton até a resposta. Estes testes fixam o
 * contrato novo: uma consulta compartilhada, papel mais alto por hierarquia e
 * falha fechada.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { papelMaisAlto, useUserRole } from '@/hooks/useUserRole';

const select = vi.fn();
const eq = vi.fn();
const from = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => from(...args),
  },
}));

let usuarioAtual: { id: string } | null = { id: 'u1' };
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: usuarioAtual, loading: false }),
}));

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

function responderCom(resultado: { data: { role: string }[] | null; error: unknown }) {
  eq.mockResolvedValue(resultado);
  select.mockReturnValue({ eq: (...a: unknown[]) => eq(...a) });
  from.mockReturnValue({ select: (...a: unknown[]) => select(...a) });
}

function envolver(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

function clienteSemRetry() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
}

/** Espelha o staleTime de 5 min do QueryClient do app (src/App.tsx:134). */
function clienteComoNoApp() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: 5 * 60 * 1000 } },
  });
}

beforeEach(() => {
  usuarioAtual = { id: 'u1' };
  from.mockReset();
  select.mockReset();
  eq.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('papelMaisAlto', () => {
  it('escolhe pela hierarquia, não pela ordem recebida', () => {
    expect(papelMaisAlto(['viewer', 'admin', 'operator'])).toBe('admin');
    expect(papelMaisAlto(['operator', 'viewer'])).toBe('operator');
    expect(papelMaisAlto(['manager', 'viewer'])).toBe('manager');
  });

  it('cai para viewer sem papel nenhum', () => {
    expect(papelMaisAlto([])).toBe('viewer');
  });

  it('ignora valor desconhecido em vez de aceitá-lo como papel', () => {
    expect(papelMaisAlto(['superuser', 'operator'])).toBe('operator');
    expect(papelMaisAlto(['superuser', null, 42])).toBe('viewer');
  });
});

describe('useUserRole', () => {
  it('resolve o papel mais alto do usuário', async () => {
    responderCom({ data: [{ role: 'viewer' }, { role: 'admin' }], error: null });
    const { result } = renderHook(() => useUserRole(), { wrapper: envolver(clienteSemRetry()) });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.role).toBe('admin');
    expect(result.current.isAdmin).toBe(true);
    expect(result.current.hasMinRole('manager')).toBe(true);
  });

  it('falha fechada: erro de leitura não libera acesso', async () => {
    responderCom({ data: null, error: { message: 'rls' } });
    const { result } = renderHook(() => useUserRole(), { wrapper: envolver(clienteSemRetry()) });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.role).toBe('viewer');
    expect(result.current.hasMinRole('admin')).toBe(false);
    expect(result.current.hasMinRole('operator')).toBe(false);
  });

  it('não fica carregando para sempre sem usuário autenticado', () => {
    usuarioAtual = null;
    responderCom({ data: [], error: null });
    const { result } = renderHook(() => useUserRole(), { wrapper: envolver(clienteSemRetry()) });

    expect(result.current.loading).toBe(false);
    expect(result.current.role).toBe('viewer');
    expect(from).not.toHaveBeenCalled();
  });

  it('consulta uma única vez para vários chamadores simultâneos', async () => {
    responderCom({ data: [{ role: 'manager' }], error: null });
    const client = clienteSemRetry();
    const Wrapper = envolver(client);

    function TresChamadores() {
      useUserRole();
      useUserRole();
      const terceiro = useUserRole();
      return <span>{terceiro.role}</span>;
    }

    const { findByText } = render(
      <Wrapper>
        <TresChamadores />
      </Wrapper>
    );

    await findByText('manager');
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith('user_roles');
  });

  it('reusa o cache em nova montagem, sem consulta nova', async () => {
    responderCom({ data: [{ role: 'operator' }], error: null });
    const Wrapper = envolver(clienteComoNoApp());

    const primeira = renderHook(() => useUserRole(), { wrapper: Wrapper });
    await waitFor(() => expect(primeira.result.current.role).toBe('operator'));
    primeira.unmount();

    const segunda = renderHook(() => useUserRole(), { wrapper: Wrapper });
    expect(segunda.result.current.role).toBe('operator');
    expect(segunda.result.current.loading).toBe(false);
    expect(from).toHaveBeenCalledTimes(1);
  });
});
