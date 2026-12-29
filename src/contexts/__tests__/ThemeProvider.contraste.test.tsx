/**
 * E073 / OBS-A3-01 — quem pede alto contraste no sistema operacional precisa
 * receber o tema de contraste na primeira visita.
 *
 * O provider consultava `(prefers-contrast: high)`, que nenhum navegador casa: o
 * valor padronizado e aceito e `more`. Com `high` a variante `contrast` nunca era
 * escolhida sozinha.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../ThemeProvider';

function Sonda() {
  const { variant } = useTheme();
  return <span data-testid="variante">{variant}</span>;
}

/** Simula o sistema operacional: so a consulta de contraste casa. */
function sistemaComContrasteAlto() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (consulta: string) =>
      ({
        matches: consulta.includes('prefers-contrast') && consulta.includes('more'),
        media: consulta,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList
  );
}

describe('ThemeProvider — alto contraste do sistema (E073)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('usa a variante contrast quando o sistema pede mais contraste', () => {
    sistemaComContrasteAlto();

    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>
    );

    expect(screen.getByTestId('variante').textContent).toBe('contrast');
    expect(document.documentElement.classList.contains('theme-contrast')).toBe(true);
  });

  it('a escolha gravada pelo usuário tem prioridade sobre o sistema', () => {
    sistemaComContrasteAlto();
    localStorage.setItem('visao-theme', JSON.stringify({ mode: 'dark', variant: 'midnight' }));

    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>
    );

    expect(screen.getByTestId('variante').textContent).toBe('midnight');
  });

  it('sem preferência de contraste no sistema, fica na variante padrão', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (consulta: string) =>
        ({
          matches: false,
          media: consulta,
          onchange: null,
          addEventListener: () => {},
          removeEventListener: () => {},
          addListener: () => {},
          removeListener: () => {},
          dispatchEvent: () => false,
        }) as unknown as MediaQueryList
    );

    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>
    );

    expect(screen.getByTestId('variante').textContent).toBe('default');
  });
});
