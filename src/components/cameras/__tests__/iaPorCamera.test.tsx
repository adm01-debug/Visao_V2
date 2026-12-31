import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';

const player = vi.fn();
vi.mock('@/components/VideoStreamPlayer', () => ({
  VideoStreamPlayer: (props: { enableContinuousAnalysis?: boolean }) => {
    player(props.enableContinuousAnalysis);
    return null;
  },
}));
vi.mock('@/components/ClipRecorderControls', () => ({ ClipRecorderControls: () => null }));

import { AvisoIaDesligada } from '../AvisoIaDesligada';
import { CameraCard } from '../CameraCard';
import { useIaPorCamera } from '@/hooks/useIaPorCamera';

function Tela() {
  const ia = useIaPorCamera();
  return (
    <MemoryRouter>
      <TooltipProvider>
        {['Portaria', 'Doca'].map((name) => (
          <CameraCard
            key={name}
            camera={{ id: name, name, status: 'online', thumbnail: 'x.jpg' } as never}
            isSelected={false}
            viewMode="grid-2x2"
            onSelect={vi.fn()}
            onExpand={vi.fn()}
            onSettings={vi.fn()}
            enableContinuousAnalysis={ia.ligadas.includes(name)}
            onToggleIa={() => ia.alternar(name)}
          />
        ))}
      </TooltipProvider>
    </MemoryRouter>
  );
}

describe('IA por câmera', () => {
  beforeEach(() => {
    localStorage.clear();
    player.mockClear();
  });

  it('começa desligada em todas as câmeras', () => {
    render(<Tela />);
    expect(player.mock.calls.every(([ligada]) => ligada === false)).toBe(true);
    expect(screen.queryByText('IA ligada')).toBeNull();
  });

  it('liga só a câmera escolhida, mostra o selo e desliga de novo', async () => {
    const user = userEvent.setup();
    render(<Tela />);
    const botao = screen.getByRole('button', { name: 'Análise por IA em Doca' });
    expect(botao).toHaveAttribute('aria-pressed', 'false');

    player.mockClear();
    await user.click(botao);
    expect(botao).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByText('IA ligada')).toHaveLength(1);
    expect(player.mock.calls.map(([ligada]) => ligada)).toEqual([false, true]);

    await user.click(botao);
    expect(screen.queryByText('IA ligada')).toBeNull();
  });

  it('também liga pelo menu da câmera, sem depender do mouse', async () => {
    const user = userEvent.setup();
    render(<Tela />);
    await user.click(screen.getAllByRole('button', { name: 'Ação' })[0]!);
    await user.click(await screen.findByRole('menuitem', { name: 'Ligar IA' }));
    expect(screen.getByRole('button', { name: 'Análise por IA em Portaria' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('avisa quantas estão sem IA e some quando todas estão ligadas', () => {
    const { rerender } = render(<AvisoIaDesligada desligadas={2} total={2} />);
    expect(screen.getByRole('status')).toHaveTextContent(
      'IA desligada nas 2 câmeras. Sem a IA, a câmera não gera alerta por análise de imagem.'
    );
    rerender(<AvisoIaDesligada desligadas={1} total={2} />);
    expect(screen.getByRole('status')).toHaveTextContent('em 1 de 2 câmeras');
    rerender(<AvisoIaDesligada desligadas={0} total={2} />);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('lembra a escolha ao voltar para a tela e ignora dado estragado', () => {
    const { result, unmount } = renderHook(() => useIaPorCamera());
    act(() => result.current.alternar('Doca'));
    unmount();
    expect(renderHook(() => useIaPorCamera()).result.current.ligadas).toEqual(['Doca']);

    localStorage.setItem('visao:ia-por-camera:v1', '{quebrado');
    expect(renderHook(() => useIaPorCamera()).result.current.ligadas).toEqual([]);
  });
});
