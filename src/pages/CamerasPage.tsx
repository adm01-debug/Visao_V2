/**
 * VISÃO - Página de Câmeras (Refatorada)
 */

import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useManagedFilters } from '@/hooks/useManagedFilters';
import {
  Camera,
  Maximize2,
  Grid3X3,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  Plus,
  X,
  HardDrive,
} from 'lucide-react';
import { useCameras } from '@/hooks/useCameras';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { useRules } from '@/hooks/useRules';
import { useIaPorCamera } from '@/hooks/useIaPorCamera';
import { AvisoIaDesligada } from '@/components/cameras/AvisoIaDesligada';
import { CameraCard, CameraDetailView, GRID_CLASSES } from '@/components/cameras';
import { AddCameraDialog } from '@/components/cameras/AddCameraDialog';
import { AddNvrDialog } from '@/components/cameras/AddNvrDialog';
import { FirstCameraEmptyState } from '@/components/cameras/FirstCameraEmptyState';
import { CameraSetupWizard } from '@/components/cameras/CameraSetupWizard';
import { CameraDetectionRulesManager } from '@/components/cameras/CameraDetectionRulesManager';
import { RtspValidationPanel } from '@/components/cameras/RtspValidationPanel';
import { useRtspValidation } from '@/hooks/useRtspValidation';
import {
  useMonitorGroups,
  type MonitorGroupCamera,
  type MonitorLayout,
} from '@/hooks/useMonitorGroups';
import { MonitorGroupSelector } from '@/components/monitor-groups/MonitorGroupSelector';
import { MonitorGroupEditor } from '@/components/monitor-groups/MonitorGroupEditor';
import { Activity, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { CameraData, ViewMode } from '@/components/cameras';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CameraSkeleton } from '@/components/ui/skeleton';
import { RequireCapability } from '@/components/permissions/RequireCapability';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { PageMeta } from '@/components/PageMeta';
import { PageContent } from '@/components/layout/MainLayout';

interface CamerasFilters {
  searchQuery: string;
  statusFilter: string;
  [key: string]: unknown;
}
const defaultCamerasFilters: CamerasFilters = { searchQuery: '', statusFilter: 'all' };

const NO_SLOTS: MonitorGroupCamera[] = [];

export function CamerasPage() {
  const [viewMode, setViewMode] = useState<ViewMode>('grid-2x2');
  const ia = useIaPorCamera();
  const { filters, setFilters, clearFilters, hasActiveFilters } = useManagedFilters<CamerasFilters>(
    {
      scope: 'cameras',
      defaults: defaultCamerasFilters,
      labels: { searchQuery: 'busca', statusFilter: 'status' },
      isActive: (key, value) => (key === 'searchQuery' ? value !== '' : value !== 'all'),
    }
  );
  const searchQuery = filters.searchQuery;
  const statusFilter = filters.statusFilter;
  const setSearchQuery = (v: string) => setFilters((p) => ({ ...p, searchQuery: v }));
  const setStatusFilter = (v: string) => setFilters((p) => ({ ...p, statusFilter: v }));
  const [selectedCamera, setSelectedCamera] = useState<string | null>(null);
  const [expandedCamera, setExpandedCamera] = useState<CameraData | null>(null);
  const [settingsCamera, setSettingsCamera] = useState<CameraData | null>(null);
  const [cameraParaRemover, setCameraParaRemover] = useState<CameraData | null>(null);
  // Nome e localizacao eram <Input defaultValue> sem value/onChange e sem botao
  // de salvar: o usuario digitava e nada era gravado. Nao havia nenhum outro
  // lugar no produto para renomear uma camera depois do cadastro.
  const [identForm, setIdentForm] = useState({ name: '', location: '' });
  const [savingIdent, setSavingIdent] = useState(false);

  useEffect(() => {
    setIdentForm({
      name: settingsCamera?.name ?? '',
      location: settingsCamera?.location ?? '',
    });
  }, [settingsCamera]);

  const identAlterado =
    !!settingsCamera &&
    (identForm.name.trim() !== (settingsCamera.name ?? '') ||
      identForm.location.trim() !== (settingsCamera.location ?? ''));
  const [addOpen, setAddOpen] = useState(false);
  const [addMode, setAddMode] = useState<'quick' | 'guided'>('quick');
  const [addNvrOpen, setAddNvrOpen] = useState(false);
  const [setupCamera, setSetupCamera] = useState<CameraData | null>(null);
  const [detectionRulesCamera, setDetectionRulesCamera] = useState<CameraData | null>(null);
  const [setupProfileId, setSetupProfileId] = useState<string | null>(null);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [groupEditorOpen, setGroupEditorOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const openAdd = (mode: 'quick' | 'guided' = 'quick') => {
    setAddMode(mode);
    setAddOpen(true);
  };
  const diag = useRtspValidation();

  const [searchParams, setSearchParams] = useSearchParams();
  const autoOpenedRef = useRef(false);
  useEffect(() => {
    if (autoOpenedRef.current) return;
    const flag = searchParams.get('novo');
    if (flag === '1' || flag === 'guided') {
      autoOpenedRef.current = true;
      openAdd('guided');
      const next = new URLSearchParams(searchParams);
      next.delete('novo');
      setSearchParams(next, { replace: true });
    } else if (flag === 'nvr') {
      autoOpenedRef.current = true;
      setAddNvrOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('novo');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const runDiag = async (target: 'primary' | 'substream') => {
    if (!settingsCamera) return;
    try {
      await diag.validate({ mode: 'camera', cameraId: settingsCamera.id, target });
    } catch {
      /* erro tratado no hook */
    }
  };

  const { cameras, loading, refetch, updateCamera, archiveCamera } = useCameras();
  // N-221: puxar para atualizar no celular, sem container de scroll proprio.
  const { progress: pullProgress, isRefreshing: pulling } = usePullToRefresh({
    onRefresh: async () => {
      await refetch();
    },
    disabled: loading,
  });
  const {
    groups,
    slotsByGroup,
    createGroup,
    renameGroup,
    changeLayout,
    deleteGroup,
    setCameras: setGroupCameras,
  } = useMonitorGroups();
  const activeGroup = useMemo(
    () => groups.find((g) => g.id === activeGroupId) ?? null,
    [groups, activeGroupId]
  );
  const groupCameraIds = useMemo(() => {
    if (!activeGroupId) return null;
    return new Set((slotsByGroup[activeGroupId] ?? NO_SLOTS).map((s) => s.camera_id));
  }, [activeGroupId, slotsByGroup]);
  useEffect(() => {
    if (activeGroupId && !groups.some((g) => g.id === activeGroupId)) setActiveGroupId(null);
  }, [groups, activeGroupId]);
  const editorSlots = useMemo(
    () => (editingGroupId ? (slotsByGroup[editingGroupId] ?? NO_SLOTS) : NO_SLOTS),
    [editingGroupId, slotsByGroup]
  );
  const groupCameraOptions = useMemo(
    () => cameras.map((c) => ({ id: c.id, name: c.name })),
    [cameras]
  );

  const { rules } = useRules();
  const activeRules = useMemo(() => rules.filter((r) => r.is_active), [rules]);
  const filteredCameras = useMemo(() => {
    return cameras.filter((camera) => {
      if (groupCameraIds && !groupCameraIds.has(camera.id)) return false;
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (
          !camera.name.toLowerCase().includes(query) &&
          !camera.location?.toLowerCase().includes(query)
        ) {
          return false;
        }
      }
      if (statusFilter !== 'all' && camera.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [cameras, searchQuery, statusFilter, groupCameraIds]);

  const stats = useMemo(
    () => ({
      total: cameras.length,
      online: cameras.filter((c) => c.status !== 'offline').length,
      alert: cameras.filter((c) => c.status === 'alert').length,
    }),
    [cameras]
  );

  const currentIndex = expandedCamera
    ? filteredCameras.findIndex((c) => c.id === expandedCamera.id)
    : -1;

  const goToPrev = () => {
    if (currentIndex > 0) setExpandedCamera(filteredCameras[currentIndex - 1]!);
  };
  const goToNext = () => {
    if (currentIndex < filteredCameras.length - 1)
      setExpandedCamera(filteredCameras[currentIndex + 1]!);
  };

  const openCreateGroup = () => {
    setEditingGroupId(null);
    setGroupEditorOpen(true);
  };
  const openEditGroup = () => {
    if (!activeGroupId) return;
    setEditingGroupId(activeGroupId);
    setGroupEditorOpen(true);
  };
  const handleGroupSave = async ({
    name,
    layout,
    cameraIds,
  }: {
    name: string;
    layout: MonitorLayout;
    cameraIds: string[];
  }) => {
    if (editingGroupId) {
      await renameGroup(editingGroupId, name);
      await changeLayout(editingGroupId, layout);
      await setGroupCameras(editingGroupId, cameraIds);
    } else {
      const created = await createGroup(name, layout);
      if (created) {
        await setGroupCameras(created.id, cameraIds);
        setActiveGroupId(created.id);
      }
    }
    setGroupEditorOpen(false);
  };
  const handleGroupDelete = async () => {
    if (!editingGroupId) return;
    await deleteGroup(editingGroupId);
    if (activeGroupId === editingGroupId) setActiveGroupId(null);
    setGroupEditorOpen(false);
  };

  return (
    <PageContent className="relative space-y-4 sm:space-y-6">
      {(pullProgress > 0 || pulling) && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2"
          style={{ opacity: pulling ? 1 : pullProgress }}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 shadow-sm">
            <RefreshCw className={cn('w-5 h-5 text-primary', pulling && 'animate-spin')} />
          </div>
        </div>
      )}
      <PageMeta
        title="Câmeras"
        description="Gerencie e monitore suas câmeras de vigilância em tempo real"
      />
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-page-title flex items-center gap-2">
            <Camera className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
            Câmeras
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {loading ? (
              '— de — online'
            ) : (
              <>
                {stats.online} de {stats.total} online
                {stats.alert > 0 && ` • ${stats.alert} em alerta`}
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={loading}
            aria-label="Atualizar câmeras"
            className="text-xs sm:text-sm"
          >
            <RefreshCw className={cn('w-4 h-4 sm:mr-2', loading && 'animate-spin')} />
            <span className="hidden sm:inline">Atualizar</span>
          </Button>
          <RequireCapability capability="cameras.manage">
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => setAddNvrOpen(true)}
              aria-label="Cadastrar NVR"
              className="text-xs sm:text-sm"
            >
              <HardDrive className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Cadastrar NVR</span>
            </Button>
          </RequireCapability>
          <RequireCapability capability="cameras.manage">
            <Button
              size="sm"
              disabled={loading}
              onClick={() => openAdd(cameras.length === 0 ? 'guided' : 'quick')}
              aria-label="Adicionar câmera"
              className="text-xs sm:text-sm"
            >
              <Plus className="w-4 h-4 sm:mr-2" />
              <span className="hidden sm:inline">Adicionar</span>
            </Button>
          </RequireCapability>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar câmeras..."
            value={searchQuery}
            disabled={loading}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter} disabled={loading}>
          <SelectTrigger className="w-36" aria-label="Filtrar por status">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="online">Online</SelectItem>
            <SelectItem value="recording">Gravando</SelectItem>
            <SelectItem value="offline">Offline</SelectItem>
          </SelectContent>
        </Select>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="w-4 h-4 mr-1" />
            Limpar
          </Button>
        )}
        <MonitorGroupSelector
          groups={groups}
          activeGroupId={activeGroupId}
          onChange={setActiveGroupId}
          onOpenEditor={openEditGroup}
          onCreateNew={openCreateGroup}
        />
        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 border rounded-lg p-1 ml-auto">
          {[
            { mode: 'grid-1x1' as ViewMode, icon: Maximize2, label: 'Grade 1 por 1' },
            { mode: 'grid-2x2' as ViewMode, icon: Grid3X3, label: 'Grade 2 por 2' },
            { mode: 'grid-3x3' as ViewMode, icon: LayoutGrid, label: 'Grade 3 por 3' },
            { mode: 'grid-4x4' as ViewMode, icon: Grid3X3, label: 'Grade 4 por 4' },
            { mode: 'list' as ViewMode, icon: List, label: 'Lista' },
          ].map(({ mode, icon: Icon, label }) => (
            <Button
              key={mode}
              variant={viewMode === mode ? 'secondary' : 'ghost'}
              size="icon"
              className="h-8 w-8"
              onClick={() => setViewMode(mode)}
              aria-label={label}
              aria-pressed={viewMode === mode}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </Button>
          ))}
        </div>
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        {loading ? 'Carregando câmeras...' : `${filteredCameras.length} câmeras`}
      </div>

      {/* Camera Grid */}
      <div aria-busy={loading} aria-live="polite">
        {loading ? (
          <div
            role="status"
            aria-label="Carregando câmeras…"
            className={cn('grid gap-4', GRID_CLASSES[viewMode])}
          >
            {Array.from({ length: 8 }).map((_, i) => (
              <CameraSkeleton key={i} />
            ))}
            <span className="sr-only">Carregando câmeras…</span>
          </div>
        ) : filteredCameras.length === 0 ? (
          cameras.length === 0 ? (
            <FirstCameraEmptyState onStart={() => openAdd('guided')} />
          ) : (
            <EmptyState
              icon={Camera}
              title="Nenhuma câmera encontrada"
              description="Nenhuma câmera corresponde aos filtros aplicados. Tente ajustar sua busca."
              secondaryActionLabel="Limpar filtros"
              onSecondaryAction={() => {
                clearFilters();
                setActiveGroupId(null);
              }}
            />
          )
        ) : (
          <div className={cn('grid gap-4', GRID_CLASSES[viewMode])}>
            <AvisoIaDesligada
              desligadas={filteredCameras.filter((c) => !ia.ligadas.includes(c.id)).length}
              total={filteredCameras.length}
            />
            {filteredCameras.map((camera) => (
              <CameraCard
                key={camera.id}
                camera={camera}
                isSelected={selectedCamera === camera.id}
                viewMode={viewMode}
                onSelect={() => setSelectedCamera(camera.id)}
                onExpand={() => setExpandedCamera(camera)}
                onSettings={() => setSettingsCamera(camera)}
                onRemove={() => setCameraParaRemover(camera)}
                enableContinuousAnalysis={ia.ligadas.includes(camera.id)}
                onToggleIa={() => ia.alternar(camera.id)}
                analysisRules={activeRules}
                searchQuery={searchQuery}
              />
            ))}
          </div>
        )}
      </div>

      {/* Camera Detail Modal */}
      <CameraDetailView
        camera={expandedCamera!}
        isOpen={!!expandedCamera}
        onClose={() => setExpandedCamera(null)}
        onPrev={goToPrev}
        onNext={goToNext}
        hasPrev={currentIndex > 0}
        hasNext={currentIndex < filteredCameras.length - 1}
      />

      <ConfirmDialog
        open={!!cameraParaRemover}
        onOpenChange={(aberto) => !aberto && setCameraParaRemover(null)}
        title="Remover câmera?"
        description={`${cameraParaRemover?.name ?? ''} sai das telas e das rotinas, junto com as zonas dela. Alertas e gravações ficam guardados, e um administrador consegue desfazer.`}
        confirmLabel="Remover"
        cancelLabel="Cancelar"
        variant="destructive"
        onConfirm={() => cameraParaRemover && void archiveCamera(cameraParaRemover.id)}
      />

      {/* Settings Sheet */}
      <Sheet
        open={!!settingsCamera}
        onOpenChange={(o) => {
          if (!o) {
            setSettingsCamera(null);
            diag.reset();
          }
        }}
      >
        <SheetContent className="overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Configurações da Câmera</SheetTitle>
            <SheetDescription>{settingsCamera?.name}</SheetDescription>
          </SheetHeader>
          {settingsCamera && (
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="cam-name">Nome</Label>
                <Input
                  id="cam-name"
                  value={identForm.name}
                  onChange={(e) => setIdentForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cam-location">Localização</Label>
                <Input
                  id="cam-location"
                  value={identForm.location}
                  onChange={(e) => setIdentForm((f) => ({ ...f, location: e.target.value }))}
                />
              </div>
              <Button
                size="sm"
                className="w-full"
                disabled={savingIdent || !identAlterado || identForm.name.trim().length === 0}
                onClick={async () => {
                  if (!settingsCamera) return;
                  setSavingIdent(true);
                  try {
                    await updateCamera(settingsCamera.id, {
                      name: identForm.name.trim(),
                      location: identForm.location.trim() || undefined,
                    });
                    toast.success('Identificação da câmera salva');
                    setSettingsCamera(null);
                  } catch {
                    /* erro ja reportado pelo hook */
                  } finally {
                    setSavingIdent(false);
                  }
                }}
              >
                {savingIdent ? (
                  <Loader2 className="h-3 w-3 mr-1 animate-spin" aria-hidden="true" />
                ) : null}
                Salvar identificação
              </Button>

              <div className="space-y-2 pt-2 border-t">
                <Label>Diagnóstico do stream</Label>
                <p className="text-xs text-muted-foreground">
                  Mede latência, jitter e detecta codec via handshake RTSP.
                </p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => runDiag('primary')}
                    disabled={diag.loading}
                  >
                    {diag.loading ? (
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    ) : (
                      <Activity className="h-3 w-3 mr-1" />
                    )}
                    Testar principal
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => runDiag('substream')}
                    disabled={diag.loading}
                  >
                    Testar substream
                  </Button>
                </div>
                {(diag.loading || diag.result || diag.error) && (
                  <RtspValidationPanel
                    result={diag.result}
                    loading={diag.loading}
                    error={diag.error}
                    compact
                  />
                )}
              </div>

              <div className="pt-4 flex gap-2">
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() => {
                    const cam = settingsCamera;
                    setSettingsCamera(null);
                    setSetupCamera(cam);
                  }}
                >
                  Zonas & Regras
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    const cam = settingsCamera;
                    setSettingsCamera(null);
                    setDetectionRulesCamera(cam);
                  }}
                >
                  Detecção visual
                </Button>
                <Button className="flex-1" onClick={() => setSettingsCamera(null)}>
                  Fechar
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
      <CameraDetectionRulesManager
        open={!!detectionRulesCamera}
        onOpenChange={(o) => {
          if (!o) setDetectionRulesCamera(null);
        }}
        cameraId={detectionRulesCamera?.id ?? null}
        cameraName={detectionRulesCamera?.name}
      />
      <AddCameraDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        mode={addMode}
        onCreated={async (cameraId, meta) => {
          const result = await refetch();
          if (addMode === 'guided' && cameraId) {
            const list =
              (result as unknown as { data?: CameraData[] } | undefined)?.data ?? cameras;
            const created =
              list.find((c) => c.id === cameraId) ?? cameras.find((c) => c.id === cameraId) ?? null;
            if (created) {
              setSetupProfileId(meta?.profileId ?? null);
              setSetupCamera(created);
            }
          }
        }}
      />
      <AddNvrDialog
        open={addNvrOpen}
        onOpenChange={setAddNvrOpen}
        onCreated={() => {
          void refetch();
        }}
      />
      <MonitorGroupEditor
        open={groupEditorOpen}
        onOpenChange={setGroupEditorOpen}
        group={editingGroupId ? activeGroup : null}
        initialSlots={editorSlots}
        availableCameras={groupCameraOptions}
        onSave={handleGroupSave}
        onDelete={editingGroupId ? handleGroupDelete : undefined}
      />
      <CameraSetupWizard
        camera={setupCamera}
        open={!!setupCamera}
        profileId={setupProfileId}
        onOpenChange={(o) => {
          if (!o) {
            setSetupCamera(null);
            setSetupProfileId(null);
          }
        }}
      />
    </PageContent>
  );
}

export default CamerasPage;
