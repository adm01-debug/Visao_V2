import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EventAlertsVirtualList, type EventAlertListItem } from '../EventAlertsVirtualList';

function makeAlerts(n: number): EventAlertListItem[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `a-${i}`,
    title: `Alerta ${i}`,
    severity: i % 2 === 0 ? 'high' : 'low',
    status: 'open',
    triggered_at: new Date(2026, 11, 29, 10, 0).toISOString(),
    camera: { name: `Camera ${i}` },
    event: { event_type: 'motion' },
  }));
}

// jsdom nao mede layout: sem altura no elemento de rolagem, o virtualizador
// acharia 0 linhas visiveis. Simulamos um container de 320px (h-80).
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      return 320;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
    configurable: true,
    get() {
      return 320;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'getBoundingClientRect', {
    configurable: true,
    value() {
      return {
        width: 400,
        height: 320,
        top: 0,
        left: 0,
        bottom: 320,
        right: 400,
        x: 0,
        y: 0,
        toJSON: () => ({}),
      };
    },
  });
});

describe('EventAlertsVirtualList', () => {
  it('com 500 alertas desenha menos de 60 botoes no DOM', () => {
    const { container } = render(
      <EventAlertsVirtualList alerts={makeAlerts(500)} onSelect={() => {}} />
    );
    expect(container.querySelectorAll('button').length).toBeLessThan(60);
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  it('informa posicao e total para o leitor de tela', () => {
    render(<EventAlertsVirtualList alerts={makeAlerts(500)} onSelect={() => {}} />);
    const itens = screen.getAllByRole('listitem');
    expect(itens[0].getAttribute('aria-label')).toContain('1 de 500');
  });

  it('clicar na linha visivel dispara a tratativa do alerta certo', () => {
    const onSelect = vi.fn();
    render(<EventAlertsVirtualList alerts={makeAlerts(500)} onSelect={onSelect} />);
    fireEvent.click(screen.getByText('Alerta 0'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].id).toBe('a-0');
  });

  it('sem alertas nao desenha nenhum botao', () => {
    const { container } = render(<EventAlertsVirtualList alerts={[]} onSelect={() => {}} />);
    expect(container.querySelectorAll('button').length).toBe(0);
  });
});
