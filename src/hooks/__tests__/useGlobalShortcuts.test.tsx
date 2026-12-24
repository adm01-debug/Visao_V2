import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const navigate = vi.fn();
vi.mock('react-router-dom', () => ({ useNavigate: () => navigate }));

import { useGlobalShortcuts } from '../useGlobalShortcuts';

function press(key: string, init: KeyboardEventInit = {}, target?: Element) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  if (target) Object.defineProperty(event, 'target', { value: target });
  window.dispatchEvent(event);
  return event;
}

describe('useGlobalShortcuts', () => {
  beforeEach(() => navigate.mockClear());

  it('Ctrl+D navega para o dashboard', () => {
    renderHook(() => useGlobalShortcuts());
    act(() => press('d', { ctrlKey: true }));
    expect(navigate).toHaveBeenCalledWith('/dashboard');
  });

  it('Ctrl+C, Ctrl+A e Ctrl+Z navegam para as telas correspondentes', () => {
    renderHook(() => useGlobalShortcuts());
    act(() => press('c', { ctrlKey: true }));
    act(() => press('a', { ctrlKey: true }));
    act(() => press('z', { ctrlKey: true }));
    expect(navigate.mock.calls.map((c) => c[0])).toEqual(['/cameras', '/alerts', '/zones']);
  });

  it('tecla sem modificador nao navega', () => {
    renderHook(() => useGlobalShortcuts());
    act(() => press('d'));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('preventDefault e chamado quando o atalho casa', () => {
    renderHook(() => useGlobalShortcuts());
    let event: KeyboardEvent | undefined;
    act(() => {
      event = press('d', { ctrlKey: true });
    });
    expect(event?.defaultPrevented).toBe(true);
  });

  it('nao dispara atalho quando o foco esta em um input', () => {
    renderHook(() => useGlobalShortcuts());
    const input = document.createElement('input');
    document.body.appendChild(input);
    act(() => press('d', { ctrlKey: true }, input));
    expect(navigate).not.toHaveBeenCalled();
    input.remove();
  });

  it('nao dispara atalho quando desabilitado', () => {
    const { result } = renderHook(() => useGlobalShortcuts());
    act(() => result.current.setEnabled(false));
    act(() => press('d', { ctrlKey: true }));
    expect(navigate).not.toHaveBeenCalled();
  });

  it('agrupa os atalhos por categoria', () => {
    const { result } = renderHook(() => useGlobalShortcuts());
    const grouped = result.current.getShortcutsByCategory();
    expect(Object.keys(grouped).length).toBeGreaterThan(0);
    const total = Object.values(grouped).reduce((acc, list) => acc + list.length, 0);
    expect(total).toBe(result.current.shortcuts.length);
  });

  it('remove o listener ao desmontar', () => {
    const { unmount } = renderHook(() => useGlobalShortcuts());
    unmount();
    act(() => press('d', { ctrlKey: true }));
    expect(navigate).not.toHaveBeenCalled();
  });
});
