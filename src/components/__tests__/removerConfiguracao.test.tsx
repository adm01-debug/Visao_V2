/**
 * Patrulha e regra de detecção são configuração, não registro: a regra E116 (guardar tudo) não
 * as alcança, e sem o botão não havia como tirá-las da câmera.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ removerPatrulha: vi.fn(), removerRegra: vi.fn() }));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: async () => ({ data: [], error: null }),
          eq: async () => ({ data: [] }),
        }),
      }),
    }),
  },
}));
vi.mock('@/hooks/useCameraPatrols', () => ({
  useCameraPatrols: () => ({
    isLoading: false,
    data: [{ id: 'p1', name: 'Doca', loop_enabled: true, stops: [] }],
  }),
  useCreatePatrol: () => ({ mutate: vi.fn(), isPending: false }),
  useDeletePatrol: () => ({ mutate: h.removerPatrulha }),
}));
vi.mock('@/hooks/useCameraDetectionRules', () => ({
  useCameraDetectionRules: () => ({
    rules: [
      {
        id: 'r1',
        name: 'Pessoa à noite',
        enabled: true,
        alert_severity: 'high',
        target_labels: ['person'],
        target_categories: [],
        min_confidence: 0.5,
        min_count: 1,
        cooldown_seconds: 60,
        active_days: [1],
        active_from: null,
        active_to: null,
      },
    ],
    loading: false,
    error: null,
    canWrite: true,
    createRule: vi.fn(),
    updateRule: vi.fn(),
    toggleRule: vi.fn(),
    deleteRule: h.removerRegra,
  }),
}));

import { CameraDetectionRulesManager } from '@/components/cameras/CameraDetectionRulesManager';
import { PtzPatrolsPanel } from '@/components/ptz/PtzPatrolsPanel';

const ptz = { presets: [], gotoPreset: vi.fn() } as unknown as React.ComponentProps<
  typeof PtzPatrolsPanel
>['ptz'];

describe('remover configuração da câmera', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.removerRegra.mockResolvedValue(undefined);
  });

  it('patrulha só sai depois de confirmar', async () => {
    render(<PtzPatrolsPanel cameraId="c1" ptz={ptz} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remover patrulha Doca' }));
    expect(h.removerPatrulha).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Remover' }));
    expect(h.removerPatrulha).toHaveBeenCalledWith({ patrolId: 'p1', cameraId: 'c1' });
  });

  it('regra de detecção só sai depois de confirmar', async () => {
    render(
      <CameraDetectionRulesManager open onOpenChange={vi.fn()} cameraId="c1" cameraName="Doca" />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Remover regra Pessoa à noite' }));
    expect(h.removerRegra).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Remover' }));
    expect(h.removerRegra).toHaveBeenCalledWith('r1');
  });
});
