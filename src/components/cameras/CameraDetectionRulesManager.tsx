/**
 * VISÃO — CameraDetectionRulesManager
 *
 * Superfície de edição das regras de detecção visual de uma câmera
 * (`camera_detection_rules`). O `process-frame` só cria alerta quando existe
 * regra ativa que casa rótulo/categoria, respeita a janela de horário e o
 * `min_confidence`; até aqui a tabela não tinha UI e ficava sempre vazia.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Plus, Trash2, Pencil, ShieldAlert } from 'lucide-react';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  useCameraDetectionRules,
  type CameraDetectionRule,
  type CameraDetectionRuleInsert,
} from '@/hooks/useCameraDetectionRules';
import { supabase } from '@/integrations/supabase/client';

interface ZoneOption {
  id: string;
  name: string;
  type: string;
}

const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
type Severity = (typeof SEVERITIES)[number];

const SEVERITY_LABEL: Record<Severity, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  critical: 'Crítica',
};

const CATEGORY_OPTIONS = [
  { value: 'person', label: 'Pessoa' },
  { value: 'vehicle', label: 'Veículo' },
  { value: 'object', label: 'Objeto' },
  { value: 'animal', label: 'Animal' },
];

const LABEL_SUGGESTIONS = [
  'person',
  'car',
  'truck',
  'motorcycle',
  'bicycle',
  'dog',
  'backpack',
  'knife',
];

const DAY_LABELS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

interface FormState {
  name: string;
  target_labels: string;
  target_categories: string[];
  min_confidence: number;
  min_count: number;
  zone_id: string | null;
  active_days: number[];
  active_from: string;
  active_to: string;
  alert_severity: Severity;
  alert_title_template: string;
  cooldown_seconds: number;
}

const EMPTY_FORM: FormState = {
  name: '',
  target_labels: 'person',
  target_categories: ['person'],
  min_confidence: 0.6,
  min_count: 1,
  zone_id: null,
  active_days: [0, 1, 2, 3, 4, 5, 6],
  active_from: '',
  active_to: '',
  alert_severity: 'medium',
  alert_title_template: '{label} detectado em {camera}',
  cooldown_seconds: 60,
};

function toForm(rule: CameraDetectionRule): FormState {
  return {
    name: rule.name,
    target_labels: rule.target_labels.join(', '),
    target_categories: rule.target_categories,
    min_confidence: rule.min_confidence,
    min_count: rule.min_count,
    zone_id: rule.zone_id,
    active_days: rule.active_days,
    active_from: rule.active_from?.substring(0, 5) ?? '',
    active_to: rule.active_to?.substring(0, 5) ?? '',
    alert_severity: rule.alert_severity as Severity,
    alert_title_template: rule.alert_title_template,
    cooldown_seconds: rule.cooldown_seconds,
  };
}

function toPayload(form: FormState): CameraDetectionRuleInsert {
  return {
    name: form.name.trim(),
    target_labels: form.target_labels
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
    target_categories: form.target_categories,
    min_confidence: form.min_confidence,
    min_count: form.min_count,
    zone_id: form.zone_id,
    active_days: form.active_days,
    active_from: form.active_from ? `${form.active_from}:00` : null,
    active_to: form.active_to ? `${form.active_to}:00` : null,
    alert_severity: form.alert_severity,
    alert_title_template: form.alert_title_template.trim() || '{label} detectado em {camera}',
    cooldown_seconds: form.cooldown_seconds,
  };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cameraId: string | null;
  cameraName?: string;
}

export function CameraDetectionRulesManager({ open, onOpenChange, cameraId, cameraName }: Props) {
  const { rules, loading, error, canWrite, createRule, updateRule, deleteRule, toggleRule } =
    useCameraDetectionRules(open ? cameraId : null);
  const [zones, setZones] = useState<ZoneOption[]>([]);
  const [editing, setEditing] = useState<CameraDetectionRule | null>(null);
  const [removing, setRemoving] = useState<CameraDetectionRule | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !cameraId) return;
    let cancelled = false;
    void (async () => {
      const { data } = await supabase
        .from('zones')
        .select('id, name, type')
        .eq('camera_id', cameraId)
        .order('name');
      if (!cancelled) setZones((data ?? []) as ZoneOption[]);
    })();
    return () => {
      cancelled = true;
    };
  }, [open, cameraId]);

  const invalid = useMemo(() => {
    if (!form) return null;
    if (!form.name.trim()) return 'Informe um nome para a regra.';
    if (form.target_labels.trim() === '' && form.target_categories.length === 0)
      return 'Escolha ao menos um rótulo ou uma categoria.';
    if (form.min_confidence < 0 || form.min_confidence > 1)
      return 'A confiança mínima precisa estar entre 0 e 1.';
    if (form.min_count < 1) return 'A contagem mínima precisa ser 1 ou mais.';
    if (form.active_days.length === 0) return 'Selecione ao menos um dia da semana.';
    if (form.active_from && form.active_to && form.active_from === form.active_to)
      return 'Horário de início e fim não podem ser iguais.';
    return null;
  }, [form]);

  const startCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, zone_id: zones[0]?.id ?? null });
  };

  const startEdit = (rule: CameraDetectionRule) => {
    setEditing(rule);
    setForm(toForm(rule));
  };

  const handleSave = async () => {
    if (!form || invalid) return;
    setSaving(true);
    try {
      if (editing) await updateRule(editing.id, toPayload(form));
      else await createRule(toPayload(form));
      setForm(null);
      setEditing(null);
    } catch {
      // o toast de erro é emitido pelo hook
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (day: number) => {
    setForm((prev) =>
      prev
        ? {
            ...prev,
            active_days: prev.active_days.includes(day)
              ? prev.active_days.filter((d) => d !== day)
              : [...prev.active_days, day].sort(),
          }
        : prev
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4" />
            Regras de detecção visual
          </DialogTitle>
          <DialogDescription>
            {cameraName ? `${cameraName} — ` : ''}
            cada regra decide quando uma detecção da análise de quadro vira alerta. Sem regra ativa,
            a câmera analisa mas não alerta.
          </DialogDescription>
        </DialogHeader>

        {!canWrite && (
          <p className="text-sm text-destructive">
            Usuário sem permissão de escrita nesta organização.
          </p>
        )}

        {form ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cdr-name">Nome</Label>
              <Input
                id="cdr-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex.: Pessoa em área restrita"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cdr-labels">Rótulos detectados (separados por vírgula)</Label>
              <Input
                id="cdr-labels"
                value={form.target_labels}
                onChange={(e) => setForm({ ...form, target_labels: e.target.value })}
                placeholder="person, car"
              />
              <div className="flex flex-wrap gap-1">
                {LABEL_SUGGESTIONS.map((label) => (
                  <button
                    key={label}
                    type="button"
                    className="text-xs px-2 py-1 rounded border hover:bg-muted"
                    onClick={() => {
                      const atual = form.target_labels
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      if (atual.includes(label)) return;
                      setForm({ ...form, target_labels: [...atual, label].join(', ') });
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Categorias</Label>
              <div className="flex flex-wrap gap-3">
                {CATEGORY_OPTIONS.map((cat) => (
                  <label key={cat.value} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={form.target_categories.includes(cat.value)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          target_categories: e.target.checked
                            ? [...form.target_categories, cat.value]
                            : form.target_categories.filter((c) => c !== cat.value),
                        })
                      }
                    />
                    {cat.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cdr-conf">
                  Confiança mínima ({form.min_confidence.toFixed(2)})
                </Label>
                <input
                  id="cdr-conf"
                  type="range"
                  min={0.1}
                  max={0.99}
                  step={0.01}
                  value={form.min_confidence}
                  onChange={(e) => setForm({ ...form, min_confidence: Number(e.target.value) })}
                  className="w-full"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cdr-count">Detecções mínimas</Label>
                <Input
                  id="cdr-count"
                  type="number"
                  min={1}
                  value={form.min_count}
                  onChange={(e) => setForm({ ...form, min_count: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Zona</Label>
                <Select
                  value={form.zone_id ?? 'none'}
                  onValueChange={(v) => setForm({ ...form, zone_id: v === 'none' ? null : v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Toda a imagem" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Toda a imagem</SelectItem>
                    {zones.map((z) => (
                      <SelectItem key={z.id} value={z.id}>
                        {z.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Severidade do alerta</Label>
                <Select
                  value={form.alert_severity}
                  onValueChange={(v) => setForm({ ...form, alert_severity: v as Severity })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SEVERITIES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {SEVERITY_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Dias ativos</Label>
              <div className="flex flex-wrap gap-2">
                {DAY_LABELS.map((label, index) => (
                  <button
                    key={label}
                    type="button"
                    className={`text-xs px-2 py-1 rounded border ${
                      form.active_days.includes(index) ? 'bg-primary text-primary-foreground' : ''
                    }`}
                    onClick={() => toggleDay(index)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cdr-from">Das (opcional)</Label>
                <Input
                  id="cdr-from"
                  type="time"
                  value={form.active_from}
                  onChange={(e) => setForm({ ...form, active_from: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cdr-to">Até (opcional)</Label>
                <Input
                  id="cdr-to"
                  type="time"
                  value={form.active_to}
                  onChange={(e) => setForm({ ...form, active_to: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cdr-title">Título do alerta</Label>
                <Input
                  id="cdr-title"
                  value={form.alert_title_template}
                  onChange={(e) => setForm({ ...form, alert_title_template: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Variáveis disponíveis: {'{label}'}, {'{camera}'}.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cdr-cool">Cooldown (segundos)</Label>
                <Input
                  id="cdr-cool"
                  type="number"
                  min={0}
                  value={form.cooldown_seconds}
                  onChange={(e) => setForm({ ...form, cooldown_seconds: Number(e.target.value) })}
                />
              </div>
            </div>

            {invalid && <p className="text-sm text-destructive">{invalid}</p>}

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setForm(null);
                  setEditing(null);
                }}
              >
                Cancelar
              </Button>
              <Button onClick={handleSave} disabled={Boolean(invalid) || saving || !canWrite}>
                {saving && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
                {editing ? 'Salvar alterações' : 'Criar regra'}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Button onClick={startCreate} disabled={!canWrite} className="w-full">
              <Plus className="h-3 w-3 mr-1" />
              Nova regra de detecção
            </Button>

            {loading && (
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" /> Carregando regras…
              </p>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
            {!loading && !error && rules.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nenhuma regra cadastrada. Enquanto não existir uma regra ativa, esta câmera analisa
                quadros mas não gera alerta.
              </p>
            )}

            {rules.map((rule) => (
              <div key={rule.id} className="rounded border p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Switch
                      checked={rule.enabled}
                      onCheckedChange={() => void toggleRule(rule)}
                      disabled={!canWrite}
                    />
                    <span className="font-medium truncate">{rule.name}</span>
                    <Badge variant="secondary">
                      {SEVERITY_LABEL[rule.alert_severity as Severity]}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => startEdit(rule)}
                      disabled={!canWrite}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setRemoving(rule)}
                      disabled={!canWrite}
                      aria-label={`Remover regra ${rule.name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <Separator />
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>
                    Rótulos: {rule.target_labels.length ? rule.target_labels.join(', ') : '—'} ·
                    Categorias:{' '}
                    {rule.target_categories.length ? rule.target_categories.join(', ') : '—'}
                  </p>
                  <p>
                    Confiança ≥ {rule.min_confidence} · Mínimo {rule.min_count} detecção(ões) ·
                    Cooldown {rule.cooldown_seconds}s
                  </p>
                  <p>
                    Dias: {rule.active_days.map((d) => DAY_LABELS[d]).join(', ') || '—'}
                    {rule.active_from && rule.active_to
                      ? ` · ${rule.active_from.substring(0, 5)}–${rule.active_to.substring(0, 5)}`
                      : ' · dia inteiro'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
        <ConfirmDialog
          open={!!removing}
          onOpenChange={(o) => !o && setRemoving(null)}
          title="Remover regra de detecção?"
          description={`A regra "${removing?.name ?? ''}" deixa de gerar alertas nesta câmera. Os alertas que ela já gerou continuam. Para só pausar, desligue a regra.`}
          confirmLabel="Remover"
          variant="destructive"
          onConfirm={() => {
            // o toast de erro é emitido pelo hook
            if (removing) void deleteRule(removing.id).catch(() => undefined);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
