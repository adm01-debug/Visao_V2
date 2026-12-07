import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { WidgetCatalog } from '../WidgetCatalog';

function abrir(ui: React.ReactElement) {
  const r = render(ui);
  fireEvent.click(screen.getByRole('button', { name: /adicionar widget/i }));
  return r;
}

describe('WidgetCatalog', () => {
  it('filtra os widgets pelo texto buscado', () => {
    abrir(<WidgetCatalog onAddWidget={vi.fn()} activeWidgetIds={[]} />);
    expect(screen.getByText('Lista de Alertas')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Buscar widget'), {
      target: { value: 'mapa' },
    });

    expect(screen.getByText('Mapa de Câmeras')).toBeInTheDocument();
    expect(screen.queryByText('Lista de Alertas')).not.toBeInTheDocument();
  });

  it('filtra por categoria e avisa quando nada corresponde', () => {
    abrir(<WidgetCatalog onAddWidget={vi.fn()} activeWidgetIds={[]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Mapas' }));
    expect(screen.getByRole('button', { name: 'Mapas' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Mapa de Câmeras')).toBeInTheDocument();
    expect(screen.queryByText('Saúde do Sistema')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Buscar widget'), {
      target: { value: 'zzzz' },
    });
    expect(screen.getByText(/Nenhum widget encontrado/i)).toBeInTheDocument();
  });

  it('adiciona o widget ao clicar no card', () => {
    const onAdd = vi.fn();
    abrir(<WidgetCatalog onAddWidget={onAdd} activeWidgetIds={[]} />);

    fireEvent.click(screen.getByText('Estatísticas', { selector: 'h4' }));
    expect(onAdd).toHaveBeenCalledWith('stats-overview');
  });
});
