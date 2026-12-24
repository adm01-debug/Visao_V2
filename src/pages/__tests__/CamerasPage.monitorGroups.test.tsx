import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  cameras: [
    { id: 'c1', name: 'Entrada', location: 'Hall', status: 'online' },
    { id: 'c2', name: 'Estacionamento', location: 'Garagem', status: 'online' },
    { id: 'c3', name: 'Depósito', location: 'Fundos', status: 'offline' },
  ],
  groups: [
    {
      id: 'g1',
      user_id: 'u1',
      name: 'Fachada',
      layout: '2x2',
      is_default: true,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    },
  ],
  slotsByGroup: {
    g1: [
      { id: 's1', group_id: 'g1', camera_id: 'c1', user_id: 'u1', slot_index: 0 },
      { id: 's2', group_id: 'g1', camera_id: 'c2', user_id: 'u1', slot_index: 1 },
    ],
  },
  createGroup: vi.fn(),
  renameGroup: vi.fn(),
  changeLayout: vi.fn(),
  deleteGroup: vi.fn(),
  setCameras: vi.fn(),
}));

vi.mock('@/hooks/useCameras', () => ({
  useCameras: () => ({ cameras: mocks.cameras, loading: false, refetch: vi.fn() }),
}));

vi.mock('@/hooks/useRules', () => ({ useRules: () => ({ rules: [] }) }));
vi.mock('@/hooks/useCapabilities', () => ({
  useCapabilities: () => ({
    capabilities: new Set(['cameras.view', 'cameras.manage']),
    loading: false,
    error: null,
    can: () => true,
    canAny: () => true,
    canAll: () => true,
    refetch: async () => {},
  }),
}));

vi.mock('@/hooks/useCameraDetectionRules', () => ({
  useCameraDetectionRules: () => ({
    rules: [],
    loading: false,
    error: null,
    canWrite: false,
    refetch: vi.fn(),
    createRule: vi.fn(),
    updateRule: vi.fn(),
    deleteRule: vi.fn(),
    toggleRule: vi.fn(),
  }),
}));

vi.mock('@/hooks/useManagedFilters', () => ({
  useManagedFilters: () => ({
    filters: { searchQuery: '', statusFilter: 'all' },
    setFilters: vi.fn(),
    clearFilters: vi.fn(),
    hasActiveFilters: false,
  }),
}));

vi.mock('@/hooks/useRtspValidation', () => ({
  useRtspValidation: () => ({ validate: vi.fn() }),
}));

// Mock com estado real: o hook de verdade recarrega grupos e slots apos cada escrita.
vi.mock('@/hooks/useMonitorGroups', async () => {
  const React = await import('react');
  return {
    useMonitorGroups: () => {
      const [groups, setGroups] = React.useState(mocks.groups);
      const [slotsByGroup, setSlotsByGroup] = React.useState(mocks.slotsByGroup);
      const createGroup = React.useCallback(async (name: string, layout: string) => {
        mocks.createGroup(name, layout);
        const created = {
          id: 'g-new',
          user_id: 'u1',
          name,
          layout,
          is_default: false,
          created_at: '',
          updated_at: '',
        };
        setGroups((prev) => [...prev, created]);
        return created;
      }, []);
      const setCameras = React.useCallback(async (groupId: string, ids: string[]) => {
        mocks.setCameras(groupId, ids);
        setSlotsByGroup((prev) => ({
          ...prev,
          [groupId]: ids.map((camera_id, slot_index) => ({
            id: `s-${slot_index}`,
            group_id: groupId,
            camera_id,
            user_id: 'u1',
            slot_index,
          })),
        }));
      }, []);
      const deleteGroup = React.useCallback(async (id: string) => {
        mocks.deleteGroup(id);
        setGroups((prev) => prev.filter((g) => g.id !== id));
      }, []);
      return {
        groups,
        slotsByGroup,
        loading: false,
        createGroup,
        renameGroup: mocks.renameGroup,
        changeLayout: mocks.changeLayout,
        deleteGroup,
        setCameras,
      };
    },
  };
});

vi.mock('@/components/monitor-groups/MonitorGroupSelector', () => ({
  MonitorGroupSelector: ({
    groups,
    activeGroupId,
    onChange,
    onOpenEditor,
    onCreateNew,
  }: {
    groups: { length: number };
    activeGroupId: string | null;
    onChange: (id: string | null) => void;
    onOpenEditor: () => void;
    onCreateNew: () => void;
  }) => (
    <div>
      <span data-testid="active-group">{activeGroupId ?? 'none'}</span>
      <span data-testid="group-count">{groups.length}</span>
      <button type="button" onClick={() => onChange('g1')}>
        grupo-g1
      </button>
      <button type="button" onClick={() => onChange(null)}>
        grupo-none
      </button>
      <button type="button" onClick={onOpenEditor}>
        editar-grupo
      </button>
      <button type="button" onClick={onCreateNew}>
        novo-grupo
      </button>
    </div>
  ),
}));

vi.mock('@/components/monitor-groups/MonitorGroupEditor', () => ({
  MonitorGroupEditor: ({
    open,
    group,
    initialSlots,
    onSave,
    onDelete,
  }: {
    open: boolean;
    group: { name: string } | null;
    initialSlots: { camera_id: string }[];
    onSave: (patch: { name: string; layout: string; cameraIds: string[] }) => void;
    onDelete?: () => void;
  }) =>
    open ? (
      <div>
        <span data-testid="editor-group">{group ? group.name : 'novo'}</span>
        <span data-testid="editor-slots">{initialSlots.map((s) => s.camera_id).join(',')}</span>
        <button
          type="button"
          onClick={() => onSave({ name: 'Fachada 2', layout: '2x2', cameraIds: ['c1'] })}
        >
          salvar-grupo
        </button>
        <button type="button" onClick={() => onDelete?.()}>
          excluir-grupo
        </button>
      </div>
    ) : null,
}));

vi.mock('@/components/cameras', () => ({
  CameraCard: ({ camera }: { camera: { name: string } }) => (
    <div data-testid="card">{camera.name}</div>
  ),
  CameraDetailView: () => null,
  GRID_CLASSES: { 'grid-1x1': '', 'grid-2x2': '', 'grid-3x3': '', 'grid-4x4': '', list: '' },
}));

vi.mock('@/components/cameras/AddCameraDialog', () => ({ AddCameraDialog: () => null }));
vi.mock('@/components/cameras/AddNvrDialog', () => ({ AddNvrDialog: () => null }));
vi.mock('@/components/cameras/FirstCameraEmptyState', () => ({
  FirstCameraEmptyState: () => null,
}));
vi.mock('@/components/cameras/CameraSetupWizard', () => ({ CameraSetupWizard: () => null }));
vi.mock('@/components/cameras/RtspValidationPanel', () => ({ RtspValidationPanel: () => null }));
vi.mock('@/components/layout/MainLayout', () => ({
  PageContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/PageMeta', () => ({ PageMeta: () => null }));
vi.mock('@/components/ui/skeleton', () => ({ CameraSkeleton: () => null }));

import { CamerasPage } from '../CamerasPage';

function renderPage() {
  return render(
    <MemoryRouter>
      <CamerasPage />
    </MemoryRouter>
  );
}

describe('CamerasPage — grupos de monitoramento', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createGroup.mockResolvedValue(undefined);
    mocks.setCameras.mockResolvedValue(undefined);
    mocks.deleteGroup.mockResolvedValue(undefined);
  });

  it('mostra todas as câmeras quando nenhum grupo está ativo', () => {
    renderPage();
    expect(screen.getByTestId('active-group').textContent).toBe('none');
    expect(screen.getByTestId('group-count').textContent).toBe('1');
    expect(screen.getAllByTestId('card')).toHaveLength(3);
  });

  it('filtra a grade pelas câmeras do grupo ativo', () => {
    renderPage();
    fireEvent.click(screen.getByText('grupo-g1'));
    expect(screen.getByTestId('active-group').textContent).toBe('g1');
    const cards = screen.getAllByTestId('card');
    expect(cards).toHaveLength(2);
    expect(cards.map((c) => c.textContent)).toEqual(['Entrada', 'Estacionamento']);
    fireEvent.click(screen.getByText('grupo-none'));
    expect(screen.getAllByTestId('card')).toHaveLength(3);
  });

  it('cria grupo, grava as câmeras e passa a filtrar por ele', async () => {
    renderPage();
    fireEvent.click(screen.getByText('novo-grupo'));
    expect(screen.getByTestId('editor-group').textContent).toBe('novo');
    fireEvent.click(screen.getByText('salvar-grupo'));
    await waitFor(() => expect(mocks.createGroup).toHaveBeenCalledWith('Fachada 2', '2x2'));
    expect(mocks.setCameras).toHaveBeenCalledWith('g-new', ['c1']);
    await waitFor(() => expect(screen.getByTestId('active-group').textContent).toBe('g-new'));
    await waitFor(() => expect(screen.getAllByTestId('card')).toHaveLength(1));
  });

  it('edita o grupo ativo com os slots carregados e exclui ao confirmar', async () => {
    renderPage();
    fireEvent.click(screen.getByText('grupo-g1'));
    fireEvent.click(screen.getByText('editar-grupo'));
    expect(screen.getByTestId('editor-group').textContent).toBe('Fachada');
    expect(screen.getByTestId('editor-slots').textContent).toBe('c1,c2');
    fireEvent.click(screen.getByText('excluir-grupo'));
    await waitFor(() => expect(mocks.deleteGroup).toHaveBeenCalledWith('g1'));
    await waitFor(() => expect(screen.getByTestId('active-group').textContent).toBe('none'));
  });
});
