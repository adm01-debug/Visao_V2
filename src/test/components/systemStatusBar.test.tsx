/**
 * N-244 — a barra de status precisa dizer a verdade quando a edge responde 503
 * e quando a rede cai (o caso mais comum em campo).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { SystemStatusBar } from '@/components/SystemStatusBar';

function resposta(corpo: unknown, status = 200) {
  return Promise.resolve({
    status,
    json: () => Promise.resolve(corpo),
  } as unknown as Response);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SystemStatusBar', () => {
  it('mostra sistema operando com a latencia medida', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => resposta({ status: 'healthy', latency_ms: 42 }))
    );
    render(<SystemStatusBar />);
    expect(await screen.findByText('Sistema operando')).toBeInTheDocument();
    expect(screen.getByText('resposta em 42 ms')).toBeInTheDocument();
  });

  it('mostra falha quando o health responde 503 unhealthy', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => resposta({ status: 'unhealthy', error: 'db_unreachable' }, 503))
    );
    render(<SystemStatusBar />);
    expect(await screen.findByText('Sistema com falha')).toBeInTheDocument();
    expect(screen.getByText('db_unreachable')).toBeInTheDocument();
  });

  it('mostra sem contato quando a rede falha', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('network down')))
    );
    render(<SystemStatusBar />);
    expect(await screen.findByText('Sem contato com o servidor')).toBeInTheDocument();
    expect(screen.getByText('network down')).toBeInTheDocument();
  });

  it('reexecuta a consulta no botao Verificar', async () => {
    const fetchMock = vi.fn(() => resposta({ status: 'healthy', latency_ms: 10 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<SystemStatusBar />);
    await screen.findByText('Sistema operando');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /verificar o status/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});
