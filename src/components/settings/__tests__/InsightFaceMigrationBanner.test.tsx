import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';

const useInsightFace = vi.fn();

vi.mock('@/lib/insightface', () => ({
  useInsightFace: () => useInsightFace(),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

import { InsightFaceMigrationBanner } from '../InsightFaceMigrationBanner';

function estado(pendentes: number, migradas: number, erro = false) {
  return {
    pendingMigration: {
      data: erro ? undefined : pendentes,
      isLoading: false,
      isError: erro,
    },
    arcfaceEmbeddings: {
      data: erro ? undefined : migradas,
      isLoading: false,
      isError: erro,
    },
    migrateBatch: { mutateAsync: vi.fn() },
  };
}

describe('InsightFaceMigrationBanner', () => {
  beforeEach(() => {
    useInsightFace.mockReset();
  });

  it('sem pessoas cadastradas nao anuncia motor ativo', () => {
    useInsightFace.mockReturnValue(estado(0, 0));
    const { container } = render(<InsightFaceMigrationBanner />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText(/ArcFace ativo/i)).toBeNull();
  });

  it('erro de consulta nao vira aviso de motor ativo nem de pendencia', () => {
    useInsightFace.mockReturnValue(estado(0, 0, true));
    const { container } = render(<InsightFaceMigrationBanner />);
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText(/ArcFace ativo/i)).toBeNull();
  });

  it('com pessoas migradas e nenhuma pendente nao diz ativo: so avisa pendencia', () => {
    useInsightFace.mockReturnValue(estado(0, 12));
    const { container } = render(<InsightFaceMigrationBanner />);
    expect(container).toBeEmptyDOMElement();
  });

  it('com pendencia mostra a migracao sem prometer 99.8% de precisao', () => {
    useInsightFace.mockReturnValue(estado(3, 5));
    render(<InsightFaceMigrationBanner />);
    expect(screen.getByRole('button', { name: /Migrar agora/i })).toBeTruthy();
    expect(screen.queryByText(/99\.8/)).toBeNull();
    expect(screen.queryByText(/ArcFace ativo/i)).toBeNull();
  });
});
