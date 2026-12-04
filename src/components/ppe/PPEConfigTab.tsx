/**
 * VISÃO - Aba de configuração da detecção de EPI por câmera.
 *
 * A tabela `ppe_configs` já existia com linhas em produção, mas nenhuma tela a
 * lia nem gravava: os valores de confiança, intervalo e tolerância nunca
 * chegavam à detecção. Esta aba é a entrada que faltava (N-073).
 */

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Loader2, Save } from 'lucide-react';

interface PpeConfig {
  id?: string;
  camera_id: string;
  enabled: boolean;
  min_confidence: number;
  detection_interval_ms: number;
  alert_on_violation: boolean;
  save_violations: boolean;
  grace_period_seconds: number;
  model_endpoint: string | null;
}

const PPE_CONFIG_DEFAULTS: Omit<PpeConfig, 'camera_id'> = {
  enabled: true,
  min_confidence: 0.65,
  detection_interval_ms: 1500,
  alert_on_violation: true,
  save_violations: true,
  grace_period_seconds: 5,
  model_endpoint: null,
};

interface PPEConfigTabProps {
  cameraId: string;
  userId: string | undefined;
}

export function PPEConfigTab({ cameraId, userId }: PPEConfigTabProps) {
  const [config, setConfig] = useState<PpeConfig>({ ...PPE_CONFIG_DEFAULTS, camera_id: cameraId });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('ppe_configs')
      .select(
        'id, camera_id, enabled, min_confidence, detection_interval_ms, alert_on_violation, save_violations, grace_period_seconds, model_endpoint'
      )
      .eq('camera_id', cameraId)
      .maybeSingle();

    if (error) {
      toast.error('Não foi possível carregar a configuração de EPI');
      setConfig({ ...PPE_CONFIG_DEFAULTS, camera_id: cameraId });
    } else if (data) {
      setConfig(data as PpeConfig);
    } else {
      setConfig({ ...PPE_CONFIG_DEFAULTS, camera_id: cameraId });
    }
    setLoading(false);
  }, [cameraId]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const salvar = async () => {
    if (!userId) {
      toast.error('Sessão expirada: entre novamente para salvar');
      return;
    }
    if (
      !Number.isFinite(config.min_confidence) ||
      config.min_confidence <= 0 ||
      config.min_confidence > 1
    ) {
      toast.error('A confiança mínima deve ficar entre 0 e 1');
      return;
    }

    setSaving(true);
    const payload = {
      camera_id: config.camera_id,
      user_id: userId,
      enabled: config.enabled,
      min_confidence: config.min_confidence,
      detection_interval_ms: config.detection_interval_ms,
      alert_on_violation: config.alert_on_violation,
      save_violations: config.save_violations,
      grace_period_seconds: config.grace_period_seconds,
      model_endpoint: config.model_endpoint,
    };

    const { data, error } = await supabase
      .from('ppe_configs')
      .upsert(payload, { onConflict: 'camera_id' })
      .select('id')
      .maybeSingle();

    setSaving(false);
    if (error) {
      toast.error(`Falha ao salvar: ${error.message}`);
      return;
    }
    if (data?.id) setConfig((c) => ({ ...c, id: data.id }));
    toast.success('Configuração de EPI salva');
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Configuração da detecção</CardTitle>
        <CardDescription>
          Vale só para a câmera selecionada acima. Sem configuração, a detecção usa os padrões.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Label htmlFor="ppe-enabled">Detecção de EPI ativa</Label>
            <p className="text-xs text-muted-foreground">
              Desligada, esta câmera não gera detecções nem violações.
            </p>
          </div>
          <Switch
            id="ppe-enabled"
            checked={config.enabled}
            onCheckedChange={(v) => setConfig((c) => ({ ...c, enabled: v }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ppe-confidence">Confiança mínima</Label>
            <Input
              id="ppe-confidence"
              type="number"
              min={0.1}
              max={1}
              step={0.05}
              value={config.min_confidence}
              onChange={(e) => setConfig((c) => ({ ...c, min_confidence: Number(e.target.value) }))}
            />
            <p className="text-xs text-muted-foreground">
              Abaixo deste valor a detecção é descartada (0 a 1).
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ppe-interval">Intervalo entre análises (ms)</Label>
            <Input
              id="ppe-interval"
              type="number"
              min={200}
              step={100}
              value={config.detection_interval_ms}
              onChange={(e) =>
                setConfig((c) => ({ ...c, detection_interval_ms: Number(e.target.value) }))
              }
            />
            <p className="text-xs text-muted-foreground">Menor valor = mais CPU e mais precisão.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ppe-grace">Carência antes de alertar (s)</Label>
            <Input
              id="ppe-grace"
              type="number"
              min={0}
              step={1}
              value={config.grace_period_seconds}
              onChange={(e) =>
                setConfig((c) => ({ ...c, grace_period_seconds: Number(e.target.value) }))
              }
            />
            <p className="text-xs text-muted-foreground">
              Tempo que a pessoa pode ficar irregular antes do alerta.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ppe-endpoint">Endpoint do modelo (opcional)</Label>
            <Input
              id="ppe-endpoint"
              placeholder="/api/ppe-detection"
              value={config.model_endpoint ?? ''}
              onChange={(e) => setConfig((c) => ({ ...c, model_endpoint: e.target.value || null }))}
            />
            <p className="text-xs text-muted-foreground">Vazio usa o modelo local do navegador.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-3">
            <Switch
              id="ppe-alert"
              checked={config.alert_on_violation}
              onCheckedChange={(v) => setConfig((c) => ({ ...c, alert_on_violation: v }))}
            />
            <Label htmlFor="ppe-alert">Gerar alerta na violação</Label>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="ppe-save"
              checked={config.save_violations}
              onCheckedChange={(v) => setConfig((c) => ({ ...c, save_violations: v }))}
            />
            <Label htmlFor="ppe-save">Guardar o histórico de violações</Label>
          </div>
        </div>

        <Button onClick={salvar} disabled={saving}>
          {saving ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4 mr-2" aria-hidden="true" />
          )}
          Salvar configuração
        </Button>
      </CardContent>
    </Card>
  );
}
