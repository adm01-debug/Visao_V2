import { describe, it, expect, beforeEach } from 'vitest';
import { render, act, screen } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../ThemeProvider';

function Sonda() {
  const { colorBlindMode, setColorBlindMode } = useTheme();
  return (
    <button onClick={() => setColorBlindMode(!colorBlindMode)}>
      {colorBlindMode ? 'ligado' : 'desligado'}
    </button>
  );
}

function classLista() {
  return document.documentElement.classList;
}

describe('ThemeProvider — modo daltônico (N-232)', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
  });

  it('não aplica a classe colorblind por padrão', () => {
    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>
    );
    expect(screen.getByRole('button').textContent).toBe('desligado');
    expect(classLista().contains('colorblind')).toBe(false);
  });

  it('aplica a classe ao ligar e persiste a preferência', () => {
    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>
    );
    act(() => {
      screen.getByRole('button').click();
    });
    expect(classLista().contains('colorblind')).toBe(true);
    expect(JSON.parse(localStorage.getItem('visao-theme') || '{}')).toMatchObject({
      colorBlindMode: true,
    });
  });

  it('restaura a preferência salva na montagem', () => {
    localStorage.setItem('visao-theme', JSON.stringify({ mode: 'dark', colorBlindMode: true }));
    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>
    );
    expect(screen.getByRole('button').textContent).toBe('ligado');
    expect(classLista().contains('colorblind')).toBe(true);
  });

  it('não perde o tema salvo ao persistir o modo daltônico', () => {
    localStorage.setItem('visao-theme', JSON.stringify({ mode: 'light', variant: 'soc' }));
    render(
      <ThemeProvider>
        <Sonda />
      </ThemeProvider>
    );
    act(() => {
      screen.getByRole('button').click();
    });
    expect(JSON.parse(localStorage.getItem('visao-theme') || '{}')).toMatchObject({
      mode: 'light',
      variant: 'soc',
      colorBlindMode: true,
    });
  });
});
