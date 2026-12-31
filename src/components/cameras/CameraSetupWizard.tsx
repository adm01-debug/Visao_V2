/**
 * VISÃO — Assistente de configuração inicial de uma câmera.
 * Etapa 1: definir zonas/locais (Entrada, Estacionamento, ...).
 * Etapa 2: aplicar regras iniciais de presença e comportamento perigoso.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { EmptyState } from '@/components/EmptyState';
import { ZoneEditorSheet } from '@/components/zones';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ruleTemplates, getSeverityLabel, type RuleTemplate } from '@/data/ruleTemplates';
import { buildDailyCron } from '@/hooks/useCameraSchedules';
import type { CameraData } from '@/components/cameras';
import type { Tables, TablesInsert, TablesUpdate, Json } from '@/integrations/supabase/types';
import { toast } from 'sonner';
import {
  ShieldAlert,
  Users,
  Layers3,
  Sparkles,
  Plus,
  Loader2,
  MapPin,
  CheckCircle2,
  XCircle,
  FlaskConical,
  Radio,
} from 'lucide-react';
import {
  applyCameraSetup,
  trackWizardEvent,
  startPostWizardDryRun,
  resetWizardSession,
  type WizardRuleInput,
} from '@/lib/wizardClient';
import { getProfileById } from '@/lib/onvifProfiles';
import { CameraIngestPushCard } from '@/components/cameras/CameraIngestPushCard';

type DbZone = Tables<'zones'>;

interface CameraSetupWizardProps {
  camera: CameraData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Perfil ONVIF/OEM detectado no autodiscover (ex.: `xiongmai-nbd80x`). */
  profileId?: string | null;
}

interface SetupSummary {
  status: 'success' | 'rollback';
  cameraName: string;
  ruleCount: number;
  zoneCount: number;
  fromCache: boolean;
  dryRunStarted: boolean;
  errorMessage?: string;
}

/** Templates recomendados para o onboarding — presença + comportamento perigoso. */
const RECOMMENDED_TEMPLATE_IDS = [
  'intrusion-detection',
  'loitering-alert',
  'perimeter-breach',
  'abandoned-object',
  'restricted-zone-entry',
  'ppe-monitoring',
] as const;

/**
 * Agenda padrão das regras criadas pelo wizard. Desligada = regra ativa 24h
 * (`schedule_cron` nulo). Quando ligada, o horário é convertido para cron de
 * 5 campos em `schedule_cron` (America/Sao_Paulo).
 */
const AGENDA_PADRAO = {
  ativa: false,
  horaInicio: '08:00',
  horaFim: '18:00',
  dias: [1, 2, 3, 4, 5],
};

interface AgendaRegras {
  ativa: boolean;
  horaInicio: string;
  horaFim: string;
  /** 0 = domingo … 6 = sábado */
  dias: number[];
}

const DIAS_SEMANA = [
  { valor: 0, sigla: 'Dom' },
  { valor: 1, sigla: 'Seg' },
  { valor: 2, sigla: 'Ter' },
  { valor: 3, sigla: 'Qua' },
  { valor: 4, sigla: 'Qui' },
  { valor: 5, sigla: 'Sex' },
  { valor: 6, sigla: 'Sáb' },
] as const;

/**
 * Converte a janela da UI (início/fim + dias) em cron de 5 campos.
 * O cron do projeto marca o INÍCIO da janela; o fim é derivado no backend.
 */
function agendarParaCron(agenda: AgendaRegras): string {
  const [h = 8, m = 0] = agenda.horaInicio
    .split(':')
    .map((n) => Number.parseInt(n, 10))
    .filter((n) => Number.isFinite(n));
  const bitmask = agenda.dias.reduce((acc, d) => acc | (1 << d), 0);
  return buildDailyCron(h, m, bitmask);
}

export function CameraSetupWizard({
  camera,
  open,
  onOpenChange,
  profileId,
}: CameraSetupWizardProps) {
  const { user } = useAuth();
  const [tab, setTab] = useState<'zones' | 'rules' | 'ingest'>('zones');
  const [zones, setZones] = useState<DbZone[]>([]);
  const [loadingZones, setLoadingZones] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<DbZone | null>(null);
  const [selectedTemplates, setSelectedTemplates] = useState<Set<string>>(
    new Set(RECOMMENDED_TEMPLATE_IDS)
  );
  const [applying, setApplying] = useState(false);
  const [summary, setSummary] = useState<SetupSummary | null>(null);
  const [agenda, setAgenda] = useState(AGENDA_PADRAO);
  const completedRef = useRef(false);

  const recommended = useMemo(
    () =>
      RECOMMENDED_TEMPLATE_IDS.map((id) => ruleTemplates.find((t) => t.id === id)).filter(
        (t): t is RuleTemplate => Boolean(t)
      ),
    []
  );

  const loadZones = useCallback(async () => {
    if (!camera?.id) return;
    setLoadingZones(true);
    const { data, error } = await supabase
      .from('zones')
      .select('*')
      .eq('camera_id', camera.id)
      .order('created_at', { ascending: false });
    if (error) {
      toast.error('Erro ao carregar zonas');
    } else {
      setZones(data ?? []);
    }
    setLoadingZones(false);
  }, [camera?.id]);

  useEffect(() => {
    if (open && camera?.id) {
      setTab('zones');
      setSelectedTemplates(new Set(RECOMMENDED_TEMPLATE_IDS));
      completedRef.current = false;
      loadZones();
      void trackWizardEvent('started', 'zones', { camera_id: camera.id });
    }
  }, [open, camera?.id, loadZones]);

  const handleSaveZone = async (data: TablesInsert<'zones'> | TablesUpdate<'zones'>) => {
    if (editingZone) {
      const { error } = await supabase
        .from('zones')
        .update(data as TablesUpdate<'zones'>)
        .eq('id', editingZone.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('zones').insert(data as TablesInsert<'zones'>);
      if (error) throw error;
    }
    await loadZones();
    if (camera?.id) {
      void trackWizardEvent('step_completed', 'zones', {
        camera_id: camera.id,
        action: editingZone ? 'zone_updated' : 'zone_created',
      });
    }
  };

  const toggleTemplate = (id: string) => {
    setSelectedTemplates((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const goToRules = () => {
    if (camera?.id) {
      void trackWizardEvent('step_completed', 'zones', {
        camera_id: camera.id,
        zones: zones.length,
        action: 'advanced_to_rules',
      });
    }
    setTab('rules');
  };

  const handleDialogOpenChange = (next: boolean) => {
    if (!next && open && !completedRef.current && camera?.id) {
      void trackWizardEvent('abandoned', tab, {
        camera_id: camera.id,
        zones: zones.length,
        selected_rules: selectedTemplates.size,
      });
    }
    onOpenChange(next);
  };

  const handleApplyRules = async () => {
    if (!camera?.id || !user?.id) return;
    const templates = recommended.filter((t) => selectedTemplates.has(t.id));
    if (templates.length === 0) {
      toast.info('Selecione ao menos uma regra para aplicar');
      return;
    }

    // Vincula cada regra à primeira zona compatível (por tipo) ou à primeira zona existente.
    const pickZoneId = (tpl: RuleTemplate): string | null => {
      if (zones.length === 0) return null;
      const byCategory = zones.find(
        (z) =>
          (tpl.category === 'security' && ['restricted', 'safety', 'tripwire'].includes(z.type)) ||
          (tpl.category === 'safety' && z.type === 'safety')
      );
      return (byCategory ?? zones[0])!.id;
    };

    const rulesPayload: WizardRuleInput[] = templates.map((tpl) => ({
      name: `${tpl.name} — ${camera.name}`,
      description: tpl.description,
      category: tpl.category,
      severity: tpl.severity,
      conditions: tpl.conditions as unknown as Json,
      actions: tpl.actions,
      zone_id: pickZoneId(tpl),
      is_active: true,
      schedule_cron: agenda.ativa ? agendarParaCron(agenda) : null,
      schedule_tz: 'America/Sao_Paulo',
    }));

    setApplying(true);
    try {
      const result = await applyCameraSetup(camera.id, [], rulesPayload);
      const dryRun = await startPostWizardDryRun(camera.id, result.rule_ids, 15);
      completedRef.current = true;
      void trackWizardEvent('completed', 'rules', {
        camera_id: camera.id,
        rules: result.rule_ids.length,
        zones: zones.length,
        from_cache: Boolean(result.from_cache),
        dry_run: Boolean(dryRun),
      });
      resetWizardSession();
      setSummary({
        status: 'success',
        cameraName: camera.name,
        ruleCount: result.rule_ids.length,
        zoneCount: zones.length,
        fromCache: Boolean(result.from_cache),
        dryRunStarted: Boolean(dryRun),
      });
      onOpenChange(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Falha ao aplicar configuração';
      toast.error('Erro ao aplicar regras', { description: message });
      void trackWizardEvent('abandoned', 'rules', {
        camera_id: camera.id,
        error: message,
        stage: 'apply_camera_setup',
      });
      setSummary({
        status: 'rollback',
        cameraName: camera.name,
        ruleCount: 0,
        zoneCount: zones.length,
        fromCache: false,
        dryRunStarted: false,
        errorMessage: message,
      });
    } finally {
      setApplying(false);
    }
  };

  if (!camera) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Configuração inicial — {camera.name}
            </DialogTitle>
            {profileId &&
              (() => {
                const profile = getProfileById(profileId);
                if (!profile) return null;
                return (
                  <div className="mt-1">
                    <Badge variant="outline" className="gap-1 border-primary/40 text-primary">
                      <Sparkles className="h-3 w-3" /> Perfil {profile.displayName} detectado
                    </Badge>
                  </div>
                );
              })()}
            <DialogDescription>
              Defina locais/zonas dentro da imagem e aplique regras de monitoramento de presença e
              comportamento perigoso em poucos cliques.
            </DialogDescription>
          </DialogHeader>

          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as 'zones' | 'rules' | 'ingest')}
            className="flex-1 flex flex-col overflow-hidden"
          >
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="zones" className="gap-2">
                <MapPin className="h-4 w-4" /> 1. Zonas ({zones.length})
              </TabsTrigger>
              <TabsTrigger value="rules" className="gap-2">
                <ShieldAlert className="h-4 w-4" /> 2. Regras iniciais
              </TabsTrigger>
              <TabsTrigger value="ingest" className="gap-2">
                <Radio className="h-4 w-4" /> 3. Envio da câmera
              </TabsTrigger>
            </TabsList>

            <TabsContent value="ingest" className="flex-1 overflow-y-auto mt-4">
              <CameraIngestPushCard cameraId={camera?.id ?? null} />
            </TabsContent>

            <TabsContent value="zones" className="flex-1 overflow-hidden mt-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm text-muted-foreground">
                  Desenhe zonas como Entrada, Estacionamento ou Área Restrita para restringir onde
                  as regras vão disparar.
                </p>
                <Button
                  size="sm"
                  onClick={() => {
                    setEditingZone(null);
                    setEditorOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4 mr-1" /> Nova zona
                </Button>
              </div>
              <ScrollArea className="h-[300px] pr-3">
                {loadingZones ? (
                  <div className="flex justify-center py-10 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : zones.length === 0 ? (
                  <EmptyState
                    icon={Layers3}
                    title="Nenhuma zona ainda"
                    description="Comece criando a primeira zona desta câmera (ex: Entrada Principal)."
                  />
                ) : (
                  <ul className="space-y-2">
                    {zones.map((z) => (
                      <li
                        key={z.id}
                        className="flex items-center justify-between p-3 rounded-md border bg-card"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: z.color || 'hsl(var(--primary))' }}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{z.name}</p>
                            <p className="text-xs text-muted-foreground capitalize">{z.type}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={z.is_active ? 'default' : 'outline'}>
                            {z.is_active ? 'Ativa' : 'Inativa'}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingZone(z);
                              setEditorOpen(true);
                            }}
                          >
                            Editar
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </ScrollArea>
              <div className="flex justify-end mt-3">
                <Button variant="secondary" onClick={goToRules}>
                  Avançar para regras →
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="rules" className="flex-1 overflow-hidden mt-4">
              <p className="text-sm text-muted-foreground mb-3">
                Ative regras iniciais aplicadas{' '}
                <span className="font-medium">apenas a esta câmera</span>. Você pode ajustar tudo
                depois em <span className="font-medium">Regras</span>.
              </p>
              <ScrollArea className="h-[320px] pr-3">
                <ul className="space-y-2">
                  {recommended.map((tpl) => {
                    const checked = selectedTemplates.has(tpl.id);
                    return (
                      <li
                        key={tpl.id}
                        className="flex items-start gap-3 p-3 rounded-md border bg-card hover:bg-muted/40 transition-colors"
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleTemplate(tpl.id)}
                          className="mt-1"
                          aria-label={`Selecionar ${tpl.name}`}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{tpl.name}</span>
                            <Badge variant="outline" className="text-xs">
                              {getSeverityLabel(tpl.severity)}
                            </Badge>
                            {tpl.category === 'security' && (
                              <Badge variant="secondary" className="text-xs gap-1">
                                <Users className="h-3 w-3" /> presença
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">{tpl.description}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </ScrollArea>

              <div className="mt-4 rounded-md border bg-card p-3 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label htmlFor="agenda-regras" className="text-sm">
                      Restringir horário
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Sem restrição, as regras valem 24h em todos os dias.
                    </p>
                  </div>
                  <Switch
                    id="agenda-regras"
                    checked={agenda.ativa}
                    onCheckedChange={(ativa) => setAgenda((prev) => ({ ...prev, ativa }))}
                    aria-label="Restringir horário das regras"
                  />
                </div>

                {agenda.ativa && (
                  <div className="space-y-3">
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Label htmlFor="agenda-inicio" className="text-xs">
                          Início
                        </Label>
                        <Input
                          id="agenda-inicio"
                          type="time"
                          value={agenda.horaInicio}
                          onChange={(e) =>
                            setAgenda((prev) => ({ ...prev, horaInicio: e.target.value }))
                          }
                        />
                      </div>
                      <div className="flex-1">
                        <Label htmlFor="agenda-fim" className="text-xs">
                          Fim
                        </Label>
                        <Input
                          id="agenda-fim"
                          type="time"
                          value={agenda.horaFim}
                          onChange={(e) =>
                            setAgenda((prev) => ({ ...prev, horaFim: e.target.value }))
                          }
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DIAS_SEMANA.map((dia) => {
                        const marcado = agenda.dias.includes(dia.valor);
                        return (
                          <Button
                            key={dia.valor}
                            type="button"
                            size="sm"
                            variant={marcado ? 'default' : 'outline'}
                            className="h-7 px-2 text-xs"
                            aria-pressed={marcado}
                            onClick={() =>
                              setAgenda((prev) => ({
                                ...prev,
                                dias: marcado
                                  ? prev.dias.filter((d) => d !== dia.valor)
                                  : [...prev.dias, dia.valor].sort((x, y) => x - y),
                              }))
                            }
                          >
                            {dia.sigla}
                          </Button>
                        );
                      })}
                    </div>
                    {agenda.dias.length === 0 && (
                      <p className="text-xs text-destructive">
                        Selecione ao menos um dia para restringir o horário.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="pt-4 border-t">
            <Button variant="ghost" onClick={() => handleDialogOpenChange(false)}>
              Fechar
            </Button>
            {tab === 'rules' && (
              <Button
                onClick={handleApplyRules}
                disabled={
                  applying ||
                  selectedTemplates.size === 0 ||
                  (agenda.ativa && agenda.dias.length === 0)
                }
              >
                {applying && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Aplicar {selectedTemplates.size} regra(s)
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ZoneEditorSheet
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        camera={
          camera
            ? {
                id: camera.id,
                name: camera.name,
                stream_protocol: (camera as unknown as { stream_protocol?: string })
                  .stream_protocol,
                thumbnail: camera.thumbnail ?? null,
              }
            : null
        }
        zone={editingZone}
        onSave={handleSaveZone}
      />

      <Dialog open={summary !== null} onOpenChange={(o) => !o && setSummary(null)}>
        <DialogContent className="max-w-md">
          {summary && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {summary.status === 'success' ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-success" />
                      Câmera pronta para monitorar
                    </>
                  ) : (
                    <>
                      <XCircle className="h-5 w-5 text-destructive" />
                      Configuração revertida
                    </>
                  )}
                </DialogTitle>
                <DialogDescription>
                  {summary.status === 'success'
                    ? `Setup aplicado com sucesso para ${summary.cameraName}.`
                    : `Nenhuma alteração foi persistida — rollback transacional garantiu integridade.`}
                </DialogDescription>
              </DialogHeader>

              {summary.status === 'success' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-md border p-3">
                      <p className="text-muted-foreground text-xs">Zonas ativas</p>
                      <p className="text-xl font-semibold">{summary.zoneCount}</p>
                    </div>
                    <div className="rounded-md border p-3">
                      <p className="text-muted-foreground text-xs">Regras aplicadas</p>
                      <p className="text-xl font-semibold">{summary.ruleCount}</p>
                    </div>
                  </div>
                  {summary.fromCache && (
                    <div className="flex items-start gap-2 rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                      <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      Reenvio detectado — reutilizamos o resultado da submissão anterior via chave
                      de idempotência.
                    </div>
                  )}
                  {summary.dryRunStarted && (
                    <div className="flex items-start gap-2 rounded-md border p-3 text-xs">
                      <FlaskConical className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                      <span>
                        <span className="font-medium">Modo teste ativo por 15 minutos.</span>{' '}
                        Detecções serão registradas sem disparar notificações reais.
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive-foreground">
                  <p className="font-medium text-destructive">Motivo da falha</p>
                  <p className="mt-1 break-words">{summary.errorMessage ?? 'Erro desconhecido'}</p>
                </div>
              )}

              <DialogFooter>
                <Button onClick={() => setSummary(null)} variant="secondary">
                  Fechar
                </Button>
                {summary.status === 'rollback' && (
                  <Button
                    onClick={() => {
                      setSummary(null);
                      onOpenChange(true);
                    }}
                  >
                    Tentar novamente
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export default CameraSetupWizard;
