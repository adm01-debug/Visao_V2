import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  useCameraPatrols,
  useCreatePatrol,
  useDeletePatrol,
  type PatrolStopInput,
} from '@/hooks/useCameraPatrols';
import type { usePtzControl } from '@/hooks/usePtzControl';

interface PtzPatrolsPanelProps {
  cameraId: string;
  ptz: ReturnType<typeof usePtzControl>;
}

const DEFAULT_DWELL = 10;

export function PtzPatrolsPanel({ cameraId, ptz }: PtzPatrolsPanelProps) {
  const { user } = useAuth();
  const patrols = useCameraPatrols(cameraId);
  const createPatrol = useCreatePatrol();
  const deletePatrol = useDeletePatrol();
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [draftStops, setDraftStops] = useState<PatrolStopInput[]>([]);
  const [newPresetId, setNewPresetId] = useState('');

  const [runningPatrolId, setRunningPatrolId] = useState<string | null>(null);
  const stopFlagRef = useRef(false);

  // Garante que a patrulha para de mover a câmera se o painel fechar.
  useEffect(() => {
    return () => {
      stopFlagRef.current = true;
    };
  }, []);

  const runPatrol = useCallback(
    async (
      patrolId: string,
      stops: Array<{ preset_number: number | null; dwell_seconds: number }>
    ) => {
      const validStops = stops.filter((s) => s.preset_number !== null);
      if (validStops.length === 0) return;
      stopFlagRef.current = false;
      setRunningPatrolId(patrolId);
      const patrol = patrols.data?.find((p) => p.id === patrolId);
      do {
        for (const stop of validStops) {
          if (stopFlagRef.current) break;
          await ptz.gotoPreset(stop.preset_number as number);
          await new Promise((resolve) =>
            setTimeout(resolve, Math.max(1, stop.dwell_seconds) * 1000)
          );
          if (stopFlagRef.current) break;
        }
      } while (!stopFlagRef.current && patrol?.loop_enabled);
      setRunningPatrolId(null);
    },
    [ptz, patrols.data]
  );

  const stopPatrol = useCallback(() => {
    stopFlagRef.current = true;
    setRunningPatrolId(null);
  }, []);

  const resetDraft = () => {
    setName('');
    setLoopEnabled(true);
    setDraftStops([]);
    setNewPresetId('');
    setCreating(false);
  };

  const addDraftStop = () => {
    if (!newPresetId) return;
    setDraftStops((s) => [...s, { preset_id: newPresetId, dwell_seconds: DEFAULT_DWELL }]);
    setNewPresetId('');
  };

  const removeDraftStop = (index: number) => {
    setDraftStops((s) => s.filter((_, i) => i !== index));
  };

  const presetName = (presetId: string) => {
    const p = ptz.presets.find((pr) => pr.id === presetId);
    return p?.name ?? `Preset ${p?.preset_number ?? '?'}`;
  };

  return (
    <div className="space-y-3">
      {patrols.isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}
      {!patrols.isLoading && (patrols.data?.length ?? 0) === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhuma patrulha cadastrada. Uma patrulha move a câmera entre presets automaticamente.
        </p>
      )}

      <div className="space-y-2">
        {patrols.data?.map((patrol) => {
          const isRunning = runningPatrolId === patrol.id;
          return (
            <div key={patrol.id} className="rounded-md border border-border p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{patrol.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {patrol.stops.length} paradas
                    {patrol.loop_enabled ? ' · em loop' : ' · uma vez'}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button
                    size="sm"
                    variant={isRunning ? 'destructive' : 'outline'}
                    disabled={runningPatrolId !== null && !isRunning}
                    onClick={() =>
                      isRunning ? stopPatrol() : void runPatrol(patrol.id, patrol.stops)
                    }
                  >
                    {isRunning ? (
                      <Pause className="h-4 w-4 mr-1" />
                    ) : (
                      <Play className="h-4 w-4 mr-1" />
                    )}
                    {isRunning ? 'Parar' : 'Iniciar'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={isRunning}
                    onClick={() => setRemoving({ id: patrol.id, name: patrol.name })}
                    aria-label={`Remover patrulha ${patrol.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {patrol.stops.map((s) => (
                  <Badge key={s.id} variant="outline" className="text-xs">
                    {s.preset_name ?? `Preset ${s.preset_number ?? '?'}`} · {s.dwell_seconds}s
                  </Badge>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <Button size="sm" variant="outline" onClick={() => setCreating(true)}>
        <Plus className="h-4 w-4 mr-1" />
        Nova patrulha
      </Button>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="Remover patrulha?"
        description={`A patrulha "${removing?.name ?? ''}" e as paradas dela saem desta câmera. Os presets continuam.`}
        confirmLabel="Remover"
        variant="destructive"
        onConfirm={() => {
          if (removing) deletePatrol.mutate({ patrolId: removing.id, cameraId });
        }}
      />

      <Dialog open={creating} onOpenChange={(o) => !o && resetDraft()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova patrulha</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="patrol-name">Nome</Label>
              <Input
                id="patrol-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex.: Perímetro externo"
                maxLength={80}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="patrol-loop">Repetir em loop</Label>
              <Switch id="patrol-loop" checked={loopEnabled} onCheckedChange={setLoopEnabled} />
            </div>
            <div className="space-y-2">
              <Label>Paradas (mín. 2, na ordem)</Label>
              <div className="space-y-1">
                {draftStops.map((stop, i) => (
                  <div
                    key={`${stop.preset_id}-${i}`}
                    className="flex items-center justify-between rounded-md border border-border px-2 py-1 text-sm"
                  >
                    <span>
                      {i + 1}. {presetName(stop.preset_id)} · {stop.dwell_seconds}s
                    </span>
                    <button
                      type="button"
                      onClick={() => removeDraftStop(i)}
                      aria-label={`Remover parada ${i + 1}`}
                    >
                      <X className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Select value={newPresetId} onValueChange={setNewPresetId}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Escolher preset" />
                  </SelectTrigger>
                  <SelectContent>
                    {ptz.presets.map((p) => (
                      <SelectItem key={p.id} value={p.id ?? ''}>
                        {p.name ?? `Preset ${p.preset_number}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" size="sm" onClick={addDraftStop}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {ptz.presets.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Salve ao menos 2 presets na aba "Presets" antes de criar uma patrulha.
                </p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={resetDraft}>
              Cancelar
            </Button>
            <Button
              disabled={!user || !name.trim() || draftStops.length < 2 || createPatrol.isPending}
              onClick={() => {
                if (!user) return;
                createPatrol.mutate(
                  {
                    cameraId,
                    userId: user.id,
                    name: name.trim(),
                    loopEnabled,
                    stops: draftStops,
                  },
                  { onSuccess: resetDraft }
                );
              }}
            >
              Criar patrulha
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
