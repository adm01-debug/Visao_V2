import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WidgetLayoutConfig } from '../WidgetLayoutConfig';

const widgets = [
  { id: 'priority', label: 'Câmeras com Alertas', visible: true, order: 0, size: 'full' as const },
  { id: 'cameras', label: 'Todas as Câmeras', visible: true, order: 1, size: 'full' as const },
];

describe('WidgetLayoutConfig', () => {
  it('arrastar uma linha sobre outra chama reorderWidgets', () => {
    const reorderWidgets = vi.fn();
    render(
      <WidgetLayoutConfig
        widgets={widgets}
        toggleWidget={() => {}}
        reorderWidgets={reorderWidgets}
        resetLayout={() => {}}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /personalizar/i }));
    const primeira = screen.getByTestId('widget-row-priority');
    const segunda = screen.getByTestId('widget-row-cameras');
    fireEvent.dragStart(primeira);
    fireEvent.dragOver(segunda);
    fireEvent.drop(segunda);
    expect(reorderWidgets).toHaveBeenCalledWith(0, 1);
  });
});
