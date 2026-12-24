/**
 * Controles que existiam na UI sem destino nenhum.
 *
 * 1. "Ver todas" no grid de câmeras do dashboard era um <button> sem onClick.
 * 2. "Exportar" no mapa de calor era um <Button> sem onClick, no cabeçalho da
 *    página, longe dos dados; agora vive no cabeçalho do componente.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DashboardCameraGrid } from '@/components/dashboard/DashboardCameraGrid';
import { HeatmapHeader } from '@/components/heatmap/HeatmapHeader';

describe('DashboardCameraGrid — "Ver todas"', () => {
  function renderGrid() {
    return render(
      <MemoryRouter>
        <DashboardCameraGrid
          uiCameras={[]}
          priorityCameras={[]}
          normalCameras={[]}
          onlineCameras={0}
          totalCameras={0}
          cameras={[]}
          cameraLayout="3x3"
          enableStreams={false}
          showMap={false}
          aiAnalysisCameras={new Set()}
          onSelectCamera={vi.fn()}
          onToggleAiAnalysis={vi.fn()}
        />
      </MemoryRouter>
    );
  }

  it('é um link e aponta para a lista de câmeras', () => {
    renderGrid();
    const link = screen.getByRole('link', { name: 'Ver todas' });
    expect(link).toHaveAttribute('href', '/cameras');
  });

  it('não deixa nenhum botão "Ver todas" sem destino', () => {
    renderGrid();
    expect(screen.queryByRole('button', { name: 'Ver todas' })).toBeNull();
  });
});

describe('HeatmapHeader — "Exportar"', () => {
  const base = {
    cameras: [{ id: 'c1', name: 'Portaria' }],
    selectedCamera: 'all',
    setSelectedCamera: vi.fn(),
    period: '24h',
    setPeriod: vi.fn(),
    loading: false,
    onRefresh: vi.fn(),
  };

  it('aciona o export de CSV e de PDF do cabeçalho', async () => {
    const onExportCSV = vi.fn();
    const onExportPDF = vi.fn();
    const usuario = userEvent.setup();
    render(<HeatmapHeader {...base} onExportCSV={onExportCSV} onExportPDF={onExportPDF} />);

    const botao = screen.getByRole('button', { name: /exportar/i });
    expect(botao).toBeEnabled();

    await usuario.click(botao);
    await usuario.click(await screen.findByRole('menuitem', { name: /CSV/i }));
    expect(onExportCSV).toHaveBeenCalledTimes(1);
    expect(onExportPDF).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole('button', { name: /exportar/i }));
    await usuario.click(await screen.findByRole('menuitem', { name: /PDF/i }));
    expect(onExportPDF).toHaveBeenCalledTimes(1);
  });

  it('desabilita o export quando não há zona para exportar', () => {
    render(<HeatmapHeader {...base} onExportCSV={vi.fn()} onExportPDF={vi.fn()} exportDisabled />);
    expect(screen.getByRole('button', { name: /exportar/i })).toBeDisabled();
  });

  it('não renderiza o menu sem handler de export', () => {
    render(<HeatmapHeader {...base} />);
    expect(screen.queryByRole('button', { name: /exportar/i })).toBeNull();
  });
});
