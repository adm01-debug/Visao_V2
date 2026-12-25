import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';

function fireBeforeUnload(): Event {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event;
}

function clickInternal(href: string, init: MouseEventInit = {}) {
  const link = document.createElement('a');
  link.setAttribute('href', href);
  const alvo = document.createElement('span');
  link.appendChild(alvo);
  document.body.appendChild(link);
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
  alvo.dispatchEvent(event);
  document.body.removeChild(link);
  return event;
}

describe('useUnsavedChanges', () => {
  let confirmMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    confirmMock = vi.fn(() => true);
    vi.stubGlobal('confirm', confirmMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('sem alteracoes nao instala nenhum aviso', () => {
    renderHook(() => useUnsavedChanges(false));

    expect(fireBeforeUnload().defaultPrevented).toBe(false);

    const clique = clickInternal('/dashboard');
    expect(clique.defaultPrevented).toBe(false);
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('com alteracoes avisa ao fechar ou recarregar a aba', () => {
    renderHook(() => useUnsavedChanges(true));

    expect(fireBeforeUnload().defaultPrevented).toBe(true);
  });

  it('bloqueia a navegacao interna quando o usuario recusa', () => {
    confirmMock.mockReturnValue(false);
    renderHook(() => useUnsavedChanges(true));

    const clique = clickInternal('/cameras');
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(clique.defaultPrevented).toBe(true);
  });

  it('deixa navegar quando o usuario confirma', () => {
    confirmMock.mockReturnValue(true);
    renderHook(() => useUnsavedChanges(true));

    const clique = clickInternal('/cameras');
    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(clique.defaultPrevented).toBe(false);
  });

  it('nao intercepta saida para outro site', () => {
    renderHook(() => useUnsavedChanges(true));

    const externo = clickInternal('https://example.com/fora');
    expect(externo.defaultPrevented).toBe(false);

    const protocoloRelativo = clickInternal('//cdn.example.com/x');
    expect(protocoloRelativo.defaultPrevented).toBe(false);

    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('ignora cliques com modificadores (nova aba, download)', () => {
    renderHook(() => useUnsavedChanges(true));

    for (const mod of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
    ]) {
      const clique = clickInternal('/cameras', mod);
      expect(clique.defaultPrevented).toBe(false);
    }
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('ignora clique que nao e o botao principal do mouse', () => {
    renderHook(() => useUnsavedChanges(true));

    const direito = clickInternal('/cameras', { button: 2 });
    expect(direito.defaultPrevented).toBe(false);
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('nao pergunta de novo quando outro handler ja cancelou o clique', () => {
    renderHook(() => useUnsavedChanges(true));

    // captura no window roda antes da captura no document
    const prevent = (e: Event) => e.preventDefault();
    window.addEventListener('click', prevent, true);
    try {
      const clique = clickInternal('/cameras');
      expect(clique.defaultPrevented).toBe(true);
      expect(confirmMock).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener('click', prevent, true);
    }
  });

  it('nao intercepta clique fora de um link', () => {
    renderHook(() => useUnsavedChanges(true));

    const div = document.createElement('div');
    document.body.appendChild(div);
    const clique = new MouseEvent('click', { bubbles: true, cancelable: true });
    div.dispatchEvent(clique);

    expect(clique.defaultPrevented).toBe(false);
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('ao desmontar, para de avisar', () => {
    const { unmount } = renderHook(() => useUnsavedChanges(true));
    unmount();

    expect(fireBeforeUnload().defaultPrevented).toBe(false);

    const clique = clickInternal('/cameras');
    expect(clique.defaultPrevented).toBe(false);
    expect(confirmMock).not.toHaveBeenCalled();
  });

  it('desligar o aviso libera a navegacao sem desmontar', () => {
    const { rerender } = renderHook(({ dirty }) => useUnsavedChanges(dirty), {
      initialProps: { dirty: true },
    });

    rerender({ dirty: false });

    const clique = clickInternal('/cameras');
    expect(clique.defaultPrevented).toBe(false);
    expect(confirmMock).not.toHaveBeenCalled();
  });
});
