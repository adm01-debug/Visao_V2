/**
 * Controles que existiam na UI sem destino nenhum.
 *
 * O "Ver todas" do grid antigo (`DashboardCameraGrid`) saiu junto com o
 * painel aposentado na E072 — o grid que está em uso é o `WidgetBoard` do
 * `DashboardV2`, coberto pelos testes do dashboard.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HeatmapHeader } from '@/components/heatmap/HeatmapHeader';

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
