/**
 * Regressao: `useDeleteAlarmScheme` existia pronto desde a Onda 217 e a tabela
 * nunca expos botao de exclusao — o operador so conseguia editar ou desabilitar,
 * e esquema errado ou de dispositivo removido ficava na conta para sempre.
 */
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { AlarmSchemeTable } from '../AlarmSchemeTable';
import type { AlarmSchemeEntry } from '@/hooks/useAlarmSchemes';
import { TooltipProvider } from '@/components/ui/tooltip';

const entrada = {
  row: {
    id: 'esq-1',
    name: 'Invasão do pátio',
    enabled: true,
    eventType: 'motion',
    updatedAt: '2026-12-18T00:00:00.000Z',
  },
  diagnosis: {
    enabled: true,
    health: 'ok',
    eventType: 'motion',
    issues: [],
    budget: { total: 1, limit: 5, refusedActionIds: [] },
  },
  draft: {
    id: 'esq-1',
    name: 'Invasão do pátio',
    enabled: true,
    eventType: 'motion',
    sourceIds: ['cam-1'],
    missingSourceIds: [],
    actions: [],
    schedule: null,
    faceLibraryIds: [],
    disconnectThresholdS: null,
  },
} as unknown as AlarmSchemeEntry;

describe('AlarmSchemeTable — exclusão', () => {
  it('mostra o botão de excluir e entrega a entrada ao onDelete', () => {
    const onDelete = vi.fn();
    render(
      <TooltipProvider>
        <AlarmSchemeTable entries={[entrada]} onDelete={onDelete} />
      </TooltipProvider>
    );

    const botao = screen.getByRole('button', { name: 'Excluir Invasão do pátio' });
    fireEvent.click(botao);

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(entrada);
  });

  it('não mostra botão de excluir quando a tela não passa onDelete', () => {
    render(
      <TooltipProvider>
        <AlarmSchemeTable entries={[entrada]} />
      </TooltipProvider>
    );

    expect(screen.queryByRole('button', { name: /^Excluir/ })).not.toBeInTheDocument();
  });
});
