import { useState, useEffect, useCallback } from 'react';
import type { StreamProtocol } from '@/types/streaming';
import type { Json } from '@/integrations/supabase/types';
import { AlertTriangle, Camera, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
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
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { VideoStreamPlayer } from '@/components/VideoStreamPlayer';
import { ZoneEditor } from '@/components/ZoneEditor';
import { validatePolygon } from '@/lib/zoneGeometry';
import { TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import {
  zoneTypeConfig,
  defaultColors,
  parsePointsData,
  locationPresets,
  type ZoneType,
  type DbZone,
  type ZoneFormData,
} from './zonesConfig';

interface ZoneEditorSheetProps {
  isOpen: boolean;
  onClose: () => void;
  camera: {
    id: string;
    name: string;
    stream_url?: string | null;
    /** HLS público — o único que pode descer ao browser (gate `check-no-plain-rtsp`). */
    substream_url?: string | null;
    stream_protocol?: string | null;
    thumbnail?: string | null;
  } | null;
  zone?: DbZone | null;
  onSave: (data: TablesInsert<'zones'> | TablesUpdate<'zones'>) => Promise<void>;
}

export function ZoneEditorSheet({ isOpen, onClose, camera, zone, onSave }: ZoneEditorSheetProps) {
  const { user } = useAuth();
  const [formData, setFormData] = useState<ZoneFormData>({
    name: '',
    type: 'counting',
    color: defaultColors[0]! ?? 0,
    is_active: true,
    pointsData: null,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [drawingMode, setDrawingMode] = useState<'rectangle' | 'polygon' | 'line'>('rectangle');
  const [geometryErrors, setGeometryErrors] = useState<string[]>([]);
  const [opacity, setOpacity] = useState(0.3);

  useEffect(() => {
    if (zone) {
      const pointsData = parsePointsData(zone.points);
      setFormData({
        name: zone.name,
        type: zone.type as ZoneType,
        color: zone.color || (defaultColors[0] ?? ''),
        is_active: zone.is_active,
        pointsData,
      });
      setOpacity(pointsData?.opacity || 0.3);
      // Zona legada pode ter polígono degenerado gravado antes deste gate existir:
      // mostra o motivo ao abrir, em vez de só barrar no salvar.
      setGeometryErrors(
        pointsData?.shape === 'polygon' ? validatePolygon(pointsData.coordinates).errors : []
      );
    } else {
      setFormData({
        name: '',
        type: 'counting',
        color: defaultColors[Math.floor(Math.random() * defaultColors.length)] ?? defaultColors[0],
        is_active: true,
        pointsData: null,
      });
      setOpacity(0.3);
      setGeometryErrors([]);
    }
  }, [zone, isOpen]);

  const handleZoneDrawn = useCallback(
    (points: { x: number; y: number }[]) => {
      const shape =
        drawingMode === 'line' ? 'line' : drawingMode === 'rectangle' ? 'rectangle' : 'polygon';
      // Polígono degenerado (auto-cruzado, vértice repetido, área ~0) dá resultado
      // indefinido no ponto-em-polígono que a edge aplica depois
      // (supabase/functions/_shared/zoneMatcher.ts), então é rejeitado antes de persistir.
      if (shape === 'polygon') {
        const validation = validatePolygon(points);
        setGeometryErrors(validation.errors);
        if (!validation.ok) {
          setFormData((f) => ({ ...f, pointsData: { shape, coordinates: points, opacity } }));
          toast.error(validation.errors[0] ?? 'Polígono inválido');
          return;
        }
        setFormData((f) => ({
          ...f,
          pointsData: { shape, coordinates: validation.cleaned, opacity },
        }));
        toast.success(`Zona desenhada com ${validation.cleaned.length} pontos`);
        return;
      }
      setGeometryErrors([]);
      setFormData((f) => ({ ...f, pointsData: { shape, coordinates: points, opacity } }));
      toast.success(`Zona desenhada com ${points.length} pontos`);
    },
    [drawingMode, opacity]
  );

  const handleSubmit = async () => {
    if (!formData.name) {
      toast.error('Nome é obrigatório');
      return;
    }
    if (!formData.pointsData || formData.pointsData.coordinates.length < 2) {
      toast.error('Desenhe a zona no vídeo');
      return;
    }
    if (formData.pointsData.shape === 'polygon') {
      const validation = validatePolygon(formData.pointsData.coordinates);
      setGeometryErrors(validation.errors);
      if (!validation.ok) {
        toast.error(validation.errors.join(' · '));
        return;
      }
    }
    if (!user?.id) {
      toast.error('Usuário não autenticado');
      return;
    }

    setIsSubmitting(true);
    try {
      const pointsWithOpacity = { ...formData.pointsData, opacity };
      if (zone) {
        await onSave({
          name: formData.name,
          type: formData.type,
          color: formData.color,
          is_active: formData.is_active,
          points: pointsWithOpacity as Json,
        });
      } else {
        await onSave({
          name: formData.name,
          type: formData.type,
          color: formData.color,
          is_active: formData.is_active,
          points: pointsWithOpacity as Json,
          camera_id: camera?.id,
          user_id: user.id,
        });
      }
      onClose();
      toast.success(zone ? 'Zona atualizada' : 'Zona criada');
    } catch {
      toast.error('Erro ao salvar');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedType = zoneTypeConfig[formData.type];

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{zone ? 'Editar Zona' : 'Criar Nova Zona'}</SheetTitle>
          <SheetDescription>Câmera: {camera?.name}</SheetDescription>
        </SheetHeader>
        <div className="space-y-6 mt-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Desenhar Zona</Label>
              <div className="flex items-center gap-1 border rounded-lg p-1">
                {(['rectangle', 'polygon', 'line'] as const).map((mode) => (
                  <Button
                    key={mode}
                    variant={drawingMode === mode ? 'secondary' : 'ghost'}
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => setDrawingMode(mode)}
                  >
                    {mode === 'rectangle' ? 'Retângulo' : mode === 'polygon' ? 'Polígono' : 'Linha'}
                  </Button>
                ))}
              </div>
            </div>
            <div className="aspect-video bg-foreground rounded-lg overflow-hidden relative border-2 border-dashed border-muted">
              {camera?.substream_url ? (
                <VideoStreamPlayer
                  cameraId={camera.id}
                  streamUrl={camera.substream_url}
                  protocol={(camera.stream_protocol as StreamProtocol) || 'hls'}
                  cameraName={camera.name}
                />
              ) : camera?.thumbnail ? (
                <img
                  src={camera.thumbnail}
                  alt={camera.name}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-muted">
                  <Camera className="w-12 h-12 text-muted-foreground" />
                </div>
              )}
              <div className="absolute inset-0">
                <ZoneEditor
                  existingZones={
                    formData.pointsData
                      ? [
                          {
                            id: 'temp',
                            name: formData.name || 'Nova Zona',
                            geometry: {
                              shape: formData.pointsData.shape,
                              points: formData.pointsData.coordinates,
                            },
                            color: formData.color,
                            opacity,
                          },
                        ]
                      : []
                  }
                  onZoneCreated={(z) => handleZoneDrawn(z.geometry?.points || [])}
                  selectedColor={formData.color}
                  drawingMode={drawingMode}
                />
              </div>
            </div>
            {geometryErrors.length > 0 && (
              <div
                role="alert"
                className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 p-2 rounded"
              >
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>
                  {geometryErrors.length === 1
                    ? geometryErrors[0]
                    : `Desenho inválido: ${geometryErrors.join(' · ')}`}
                </span>
              </div>
            )}
            {formData.pointsData && geometryErrors.length === 0 && (
              <div className="flex items-center gap-2 text-sm text-success bg-success/10 p-2 rounded">
                <Check className="w-4 h-4" />
                Zona desenhada: {formData.pointsData.shape} com{' '}
                {formData.pointsData.coordinates.length} pontos
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto h-6 text-xs"
                  onClick={() => {
                    setFormData((f) => ({ ...f, pointsData: null }));
                    setGeometryErrors([]);
                  }}
                >
                  Limpar
                </Button>
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="location-preset">Local (opcional)</Label>
              <Select
                value=""
                onValueChange={(presetId) => {
                  const preset = locationPresets.find((p) => p.id === presetId);
                  if (preset) setFormData((f) => ({ ...f, name: preset.name, type: preset.type }));
                }}
              >
                <SelectTrigger id="location-preset">
                  <SelectValue placeholder="Escolha um local pronto (ex: Entrada, Estacionamento)…" />
                </SelectTrigger>
                <SelectContent>
                  {locationPresets.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Preenche automaticamente o nome e o tipo mais adequado.
              </p>
            </div>
            <div className="col-span-2">
              <Label htmlFor="name">Nome da Zona *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex: Entrada Principal"
              />
            </div>
            <div>
              <Label htmlFor="type">Tipo</Label>
              <Select
                value={formData.type}
                onValueChange={(v) => setFormData((f) => ({ ...f, type: v as ZoneType }))}
              >
                <SelectTrigger id="type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(zoneTypeConfig).map(([key, config]) => (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <div className={cn('w-2 h-2 rounded-full', config.bgColor)} />
                        {config.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">{selectedType?.description}</p>
            </div>
            <div>
              <Label>Cor</Label>
              <div className="flex items-center gap-2 mt-2">
                {defaultColors.map((color) => (
                  <button
                    key={color}
                    className={cn(
                      'w-7 h-7 rounded-lg transition-all',
                      formData.color === color && 'ring-2 ring-offset-2 ring-primary'
                    )}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData((f) => ({ ...f, color }))}
                  />
                ))}
              </div>
            </div>
            <div className="col-span-2">
              <Label>Opacidade: {Math.round(opacity * 100)}%</Label>
              <Slider
                value={[opacity * 100]}
                onValueChange={([v]) => setOpacity(v! / 100)}
                min={10}
                max={80}
                step={5}
                className="mt-2"
              />
            </div>
          </div>
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div>
              <p className="text-sm font-medium">Zona Ativa</p>
              <p className="text-xs text-muted-foreground">Desative para pausar monitoramento</p>
            </div>
            <Switch
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData((f) => ({ ...f, is_active: checked }))}
            />
          </div>
          <div className="flex items-center gap-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose} className="flex-1">
              Cancelar
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || !formData.pointsData || geometryErrors.length > 0}
              className="flex-1"
            >
              {isSubmitting ? 'Salvando...' : zone ? 'Atualizar' : 'Criar Zona'}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
