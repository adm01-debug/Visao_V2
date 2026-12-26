import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

/**
 * E043 (N-375) — ErrorBoundary de verdade: filho que lança mostra a tela de
 * erro, reporta ao errorReporter e "Tentar novamente" remonta o filho.
 */
const reporter = vi.hoisted(() => ({ captureComponentError: vi.fn() }));
vi.mock('@/lib/errorReporter', () => ({ errorReporter: reporter }));
vi.mock('@/lib/logger', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

import { ErrorBoundary } from '@/components/ErrorBoundary';

let deveFalhar = true;
function Filho() {
  if (deveFalhar) throw new Error('falha proposital do teste');
  return <span>conteudo recuperado</span>;
}

beforeEach(() => {
  deveFalhar = true;
  reporter.captureComponentError.mockClear();
  // O React escreve o erro no console ao capturar; silencia para o teste ficar limpo.
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ErrorBoundary', () => {
  it('mostra a tela de erro quando o filho lanca', () => {
    render(
      <ErrorBoundary>
        <Filho />
      </ErrorBoundary>
    );
    expect(screen.getByText('Algo deu errado')).toBeDefined();
  });

  it('reporta o erro ao errorReporter uma vez', () => {
    render(
      <ErrorBoundary>
        <Filho />
      </ErrorBoundary>
    );
    expect(reporter.captureComponentError).toHaveBeenCalledTimes(1);
    expect(reporter.captureComponentError.mock.calls[0][0]).toBeInstanceOf(Error);
  });

  it('"Tentar novamente" remonta o filho', () => {
    render(
      <ErrorBoundary>
        <Filho />
      </ErrorBoundary>
    );
    expect(screen.getByText('Algo deu errado')).toBeDefined();
    deveFalhar = false;
    fireEvent.click(screen.getByText('Tentar novamente'));
    expect(screen.getByText('conteudo recuperado')).toBeDefined();
  });

  it('fallback proprio substitui a tela padrao', () => {
    render(
      <ErrorBoundary fallback={<span>tela propria</span>}>
        <Filho />
      </ErrorBoundary>
    );
    expect(screen.getByText('tela propria')).toBeDefined();
    expect(screen.queryByText('Algo deu errado')).toBeNull();
  });

  it('filho saudavel nao e interceptado', () => {
    deveFalhar = false;
    render(
      <ErrorBoundary>
        <Filho />
      </ErrorBoundary>
    );
    expect(screen.getByText('conteudo recuperado')).toBeDefined();
    expect(reporter.captureComponentError).not.toHaveBeenCalled();
  });
});
