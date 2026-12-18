import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SystemHealthWidget } from '../SystemHealthWidget';

const useCamerasMock = vi.fn();
const useOnlineStatusMock = vi.fn();

vi.mock('@/hooks/useCameras', () => ({
  useCameras: () => useCamerasMock(),
}));

vi.mock('@/hooks/useOnlineStatus', () => ({
  useOnlineStatus: () => useOnlineStatusMock(),
}));

function comCameras(onlines: number, total: number) {
  return Array.from({ length: total }, (_, i) => ({
    id: `c${i}`,
    status: i < onlines ? 'online' : 'offline',
  }));
}

describe('SystemHealthWidget', () => {
  beforeEach(() => {
    useCamerasMock.mockReset();
    useOnlineStatusMock.mockReset();
  });

  it('diz Saudável quando rede, banco e câmeras estão bem', () => {
    useCamerasMock.mockReturnValue({ cameras: comCameras(10, 10), loading: false, error: null });
    useOnlineStatusMock.mockReturnValue(true);

    render(<SystemHealthWidget />);

    expect(screen.getByText('Saudável')).toBeInTheDocument();
  });

  // Regressao: networkStatus e databaseStatus eram literais 'online' no codigo,
  // entao Rede e DB ficavam verdes e o cartao dizia "Saudavel" com o sistema cego.
  it('não diz Saudável com a rede caída, mesmo com todas as câmeras online', () => {
    useCamerasMock.mockReturnValue({ cameras: comCameras(10, 10), loading: false, error: null });
    useOnlineStatusMock.mockReturnValue(false);

    render(<SystemHealthWidget />);

    expect(screen.queryByText('Saudável')).not.toBeInTheDocument();
    expect(screen.getByText('Crítico')).toBeInTheDocument();
  });

  it('não diz Saudável quando a leitura do banco falha', () => {
    useCamerasMock.mockReturnValue({
      cameras: comCameras(10, 10),
      loading: false,
      error: 'Could not query the database for the schema cache',
    });
    useOnlineStatusMock.mockReturnValue(true);

    render(<SystemHealthWidget />);

    expect(screen.queryByText('Saudável')).not.toBeInTheDocument();
    expect(screen.getByText('Crítico')).toBeInTheDocument();
  });

  it('continua refletindo a saúde das câmeras quando rede e banco estão bem', () => {
    useCamerasMock.mockReturnValue({ cameras: comCameras(6, 10), loading: false, error: null });
    useOnlineStatusMock.mockReturnValue(true);

    render(<SystemHealthWidget />);

    expect(screen.getByText('Atenção')).toBeInTheDocument();
    expect(screen.getByText('60%')).toBeInTheDocument();
  });
});
