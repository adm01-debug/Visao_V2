/**
 * N-088 - Painel de retencao por camera.
 *
 * `recording_configs.retention_days` existia no banco e nunca era escrito:
 * a UI de cameras nao tinha campo e a limpeza usava sempre o mesmo prazo.
 */
import { useState } from 'react';
import { HardDrive, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useRecordingRetention,
  RETENTION_MAX_DAYS,
  RETENTION_MIN_DAYS,
  type RecordingConfig,
} from '@/hooks/useRecordingRetention';

interface CameraOption {
  id: string;
  name: string;
}

interface CameraRetentionRowProps {
  camera: CameraOption;
  config: RecordingConfig | undefined;
  saving: boolean;
  onSave: (cameraId: string, days: number) => Promise<boolean>;
}

function CameraRetentionRow({ camera, config, saving, onSave }: CameraRetentionRowProps) {
  const [days, setDays] = useState<number>(config?.retention_days ?? 30);
  const [dirty, setDirty] = useState(false);

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border/40 bg-card/40 p-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{camera.name}</p>
        <p className="text-xs text-muted-foreground">
          {config
            ? `Retencao atual: ${config.retention_days} dias`
            : 'Sem configuracao - usando 30 dias'}
        </p>
      </div>
      <div className="flex items-end gap-2">
        <div className="w-28">
          <Label htmlFor={`retention-${camera.id}`} className="text-xs text-muted-foreground">
            Dias
          </Label>
          <Input
            id={`retention-${camera.id}`}
            type="number"
            min={RETENTION_MIN_DAYS}
            max={RETENTION_MAX_DAYS}
            value={days}
            onChange={(e) => {
              setDays(Number(e.target.value));
              setDirty(true);
            }}
            className="h-9 border-border/40"
          />
        </div>
        <Button
          size="sm"
          disabled={saving || !dirty}
          onClick={async () => {
            const ok = await onSave(camera.id, days);
            if (ok) setDirty(false);
          }}
          aria-label={`Salvar retencao de ${camera.name}`}
        >
          <Save className="mr-1 h-3.5 w-3.5" />
          Salvar
        </Button>
      </div>
    </div>
  );
}

interface RetentionSettingsPanelProps {
  cameras: CameraOption[];
}

export function RetentionSettingsPanel({ cameras }: RetentionSettingsPanelProps) {
  const { loading, saving, configFor, saveRetention } = useRecordingRetention();

  return (
    <Card className="border-border/40 bg-card/60">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <HardDrive className="h-4 w-4 text-accent-foreground" />
          Retencao por camera
        </CardTitle>
        <CardDescription>
          Quantos dias as gravacoes de cada camera ficam guardadas ({RETENTION_MIN_DAYS} a{' '}
          {RETENTION_MAX_DAYS} dias).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : cameras.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Cadastre uma camera para definir a retencao das gravacoes.
          </p>
        ) : (
          cameras.map((camera) => (
            <CameraRetentionRow
              key={camera.id}
              camera={camera}
              config={configFor(camera.id)}
              saving={saving}
              onSave={saveRetention}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
