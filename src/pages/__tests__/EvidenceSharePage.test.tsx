/**
 * N-084 — a página de recebimento precisa recusar o que o servidor recusou e
 * não oferecer download de cópia com selo quebrado.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const invoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));

import EvidenceSharePage from '../EvidenceSharePage';

function renderAt(token?: string) {
  const path = token === undefined ? '/compartilhamento-invalido' : `/share/evidence/${token}`;
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/share/evidence/:token" element={<EvidenceSharePage />} />
        <Route path="/compartilhamento-invalido" element={<EvidenceSharePage />} />
      </Routes>
    </MemoryRouter>
  );
}

function httpError(code: string, detail?: string) {
  return {
    context: { json: async () => ({ error: code, detail }) },
  };
}

beforeEach(() => {
  invoke.mockReset();
});

describe('EvidenceSharePage', () => {
  it('mostra mensagem própria quando o link expirou, foi revogado ou esgotou', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError('link_unusable') });
    renderAt('abc');

    expect(
      await screen.findByText(/expirou, foi revogado ou já atingiu o número de acessos/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Link não utilizável/i)).toBeInTheDocument();
  });

  it('não entrega o dossiê em 409 de selo quebrado', async () => {
    invoke.mockResolvedValue({
      data: null,
      error: httpError('seal_broken', 'A exportação guardada não confere.'),
    });
    renderAt('abc');

    expect(await screen.findByText(/não confere com o próprio selo/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /baixar cópia/i })).not.toBeInTheDocument();
  });

  it('envia o token recebido pela rota para o verbo redeem', async () => {
    invoke.mockResolvedValue({ data: null, error: httpError('link_unusable') });
    renderAt('tok-123');

    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(1));
    expect(invoke).toHaveBeenCalledWith('evidence-share', {
      body: { action: 'redeem', token: 'tok-123' },
    });
  });

  it('sem token na rota não chama o servidor e explica o motivo', async () => {
    renderAt();
    await waitFor(() =>
      expect(screen.getByText(/Endereço sem token de compartilhamento/i)).toBeInTheDocument()
    );
    expect(invoke).not.toHaveBeenCalled();
  });
});
