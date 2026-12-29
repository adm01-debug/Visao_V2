/**
 * N-092 — diálogo de selagem: a tela que fecha a cadeia de custódia.
 *
 * Antes dele, `/evidence-exports` só conferia selos feitos por script. Aqui o
 * operador escolhe a câmera, a janela (máximo 24h), vê exatamente quais arquivos
 * entram na prova, declara se os pixels foram alterados e manda selar. O
 * servidor calcula hash raiz, autoria e carimbo de tempo — a tela não afirma
 * nada disso.
 *
 * Honestidade de estado vazio: `media_assets` hoje tem 0 linhas (nenhuma
 * gravação jamais subiu). Em vez de falhar com "erro", o diálogo explica que não
 * existe arquivo com checksum para selar e o que precisa acontecer antes.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useResolveMediaUrl, type ResolveMediaUrlResult } from '@/hooks/useResolveMediaUrl';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Loader2, Lock, Plus, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react';
import { useCameras } from '@/hooks/useCameras';
import { useEvidenceSeal, useSealCandidates, type SealedExport } from '@/hooks/useEvidenceSeal';
import {
  buildSealSegments,
  checkSealWindow,
  SEAL_MAX_SEGMENTS,
  SEAL_SKIP_LABEL,
  type MediaAssetCandidate,
  type SealSkipReason,
} from '@/lib/evidence/sealFromMediaAssets';
import type { TransformationKind } from '@/lib/evidence/custodyManifest';

export interface EvidenceSealDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onSealed?: (sealed: SealedExport) => void;
}

interface TransformationDraft {
  readonly id: number;
  readonly kind: TransformationKind;
  readonly detail: string;
  readonly tool: string;
}

const TRANSFORMATION_OPTIONS: ReadonlyArray<{ value: TransformationKind; label: string }> = [
  { value: 'watermark', label: 'Marca d’água' },
  { value: 'transcode', label: 'Recodificação' },
  { value: 'redaction', label: 'Tarja / ocultação' },
  { value: 'trim', label: 'Corte de trecho' },
  { value: 'concat', label: 'Junção de trechos' },
];

const VERDICT_LABEL: Record<SealedExport['verdict'], string> = {
  admissible: 'Admissível',
  weakened: 'Enfraquecida',
  broken: 'Rompe a cadeia',
};

function toLocalInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function localInputToIso(value: string): string {
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : '';
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

const defaultWindow = () => {
  const to = new Date();
  const from = new Date(to.getTime() - 60 * 60 * 1000);
  return { from: toLocalInput(from), to: toLocalInput(to) };
};

export function EvidenceSealDialog({ open, onOpenChange, onSealed }: EvidenceSealDialogProps) {
  const { cameras, loading: camerasLoading, error: camerasError } = useCameras();
  const initial = defaultWindow();
  const [cameraId, setCameraId] = useState('');
  const [fromLocal, setFromLocal] = useState(initial.from);
  const [toLocal, setToLocal] = useState(initial.to);
  const [pixelsAltered, setPixelsAltered] = useState<'sim' | 'nao' | ''>('');
  const [transformations, setTransformations] = useState<TransformationDraft[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sealed, setSealed] = useState<SealedExport | null>(null);
  const [nextId, setNextId] = useState(1);

  useEffect(() => {
    if (open) return;
    const fresh = defaultWindow();
    setFromLocal(fresh.from);
    setToLocal(fresh.to);
    setPixelsAltered('');
    setTransformations([]);
    setSubmitError(null);
    setSealed(null);
    setNextId(1);
  }, [open]);

  useEffect(() => {
    if (!open || cameraId) return;
    const firstCamera = cameras.length > 0 ? cameras[0] : undefined;
    if (firstCamera) setCameraId(firstCamera.id);
  }, [open, cameraId, cameras]);

  const windowCheck = useMemo(
    () => checkSealWindow(localInputToIso(fromLocal), localInputToIso(toLocal), Date.now()),
    [fromLocal, toLocal]
  );

  const candidates = useSealCandidates(
    cameraId || null,
    windowCheck.ok ? (windowCheck.fromUtc as string) : null,
    windowCheck.ok ? (windowCheck.toUtc as string) : null
  );

  const draft = useMemo(
    () => buildSealSegments(candidates.data?.assets ?? [], SEAL_MAX_SEGMENTS),
    [candidates.data]
  );

  const skipSummary = useMemo(() => {
    const counts = new Map<SealSkipReason, number>();
    for (const skipped of draft.skipped) {
      counts.set(skipped.reason, (counts.get(skipped.reason) ?? 0) + 1);
    }
    return [...counts.entries()];
  }, [draft.skipped]);

  const { seal, isSealing } = useEvidenceSeal();

  const addTransformation = () => {
    setTransformations((prev) => [
      ...prev,
      { id: nextId, kind: 'watermark', detail: '', tool: 'Painel Visão V2' },
    ]);
    setNextId((prev) => prev + 1);
  };

  const updateTransformation = (id: number, patch: Partial<TransformationDraft>) => {
    setTransformations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const transformationsReady =
    pixelsAltered !== 'sim' ||
    transformations.every((item) => item.detail.trim().length >= 3 && item.tool.trim().length >= 2);

  const canSubmit =
    Boolean(cameraId) &&
    windowCheck.ok &&
    draft.segments.length > 0 &&
    pixelsAltered !== '' &&
    transformationsReady &&
    !isSealing;

  const handleSubmit = async () => {
    if (!canSubmit || !windowCheck.ok) return;
    setSubmitError(null);
    const outcome = await seal({
      cameraId,
      fromUtc: windowCheck.fromUtc as string,
      toUtc: windowCheck.toUtc as string,
      segments: draft.segments,
      transformations:
        pixelsAltered === 'sim'
          ? transformations.map((item) => ({
              kind: item.kind,
              detail: item.detail.trim(),
              tool: item.tool.trim(),
            }))
          : [],
      pixelsAltered: pixelsAltered === 'sim',
    });
    if (outcome.ok && outcome.sealed) {
      setSealed(outcome.sealed);
      onSealed?.(outcome.sealed);
    } else {
      setSubmitError(outcome.message);
    }
  };

  const handleOpenChange = (next: boolean) => onOpenChange(next);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-primary" aria-hidden="true" />
            Selar exportação probatória
          </DialogTitle>
          <DialogDescription>
            O servidor calcula a corrente de custódia a partir dos arquivos reais e grava o selo
            imutável. Aqui você só descreve o que pedir — não assina nada em nome do sistema.
          </DialogDescription>
        </DialogHeader>

        {sealed ? (
          <div className="space-y-4">
            <Alert className="border-success/40">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
              <AlertTitle>Exportação selada</AlertTitle>
              <AlertDescription>
                Veredito: <strong>{VERDICT_LABEL[sealed.verdict]}</strong> · cobertura{' '}
                {(sealed.coverageRatio * 100).toFixed(1)}% · {sealed.gapCount} lacuna(s) na linha do
                tempo.
              </AlertDescription>
            </Alert>
            <dl className="space-y-1 text-xs text-muted-foreground">
              <div className="flex gap-2">
                <dt className="font-medium text-foreground">Exportação:</dt>
                <dd className="break-all font-mono">{sealed.exportId}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-foreground">Hash raiz:</dt>
                <dd className="break-all font-mono">{sealed.rootHash || '—'}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="font-medium text-foreground">Selado em:</dt>
                <dd>{new Date(sealed.sealedAt).toLocaleString('pt-BR')}</dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">
              O registro abaixo já mostra a exportação. Use “Conferir” para reconferir ou “Dossiê”
              para entregar a cópia portátil a terceiros.
            </p>
            <DialogFooter>
              <Button onClick={() => handleOpenChange(false)}>Fechar</Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-5">
            {camerasError && (
              <Alert variant="destructive">
                <AlertTitle>Falha ao carregar câmeras</AlertTitle>
                <AlertDescription>{camerasError}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="seal-camera">Câmera</Label>
              <Select value={cameraId} onValueChange={setCameraId}>
                <SelectTrigger id="seal-camera">
                  <SelectValue
                    placeholder={camerasLoading ? 'Carregando câmeras…' : 'Escolha a câmera'}
                  />
                </SelectTrigger>
                <SelectContent>
                  {cameras.map((camera) => (
                    <SelectItem key={camera.id} value={camera.id}>
                      {camera.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!camerasLoading && cameras.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  Nenhuma câmera cadastrada — o selo precisa de uma câmera sua.
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="seal-from">Início da janela</Label>
                <Input
                  id="seal-from"
                  type="datetime-local"
                  value={fromLocal}
                  onChange={(e) => setFromLocal(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="seal-to">Fim da janela</Label>
                <Input
                  id="seal-to"
                  type="datetime-local"
                  value={toLocal}
                  onChange={(e) => setToLocal(e.target.value)}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Máximo de 24 horas por selo, até {SEAL_MAX_SEGMENTS} arquivos. Janela maior produz
              cobertura baixa e enfraquece a prova.
            </p>

            {!windowCheck.ok && windowCheck.message && (
              <Alert>
                <TriangleAlert className="h-4 w-4" aria-hidden="true" />
                <AlertDescription>{windowCheck.message}</AlertDescription>
              </Alert>
            )}

            {windowCheck.ok && (
              <div className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    {draft.segments.length} de {candidates.data?.assets.length ?? 0} arquivo(s)
                    seláveis
                  </Badge>
                  <Badge variant="outline">{formatBytes(draft.totalBytes)}</Badge>
                  {draft.ignoredForLimit > 0 && (
                    <Badge variant="destructive">
                      {draft.ignoredForLimit} fora do teto de {SEAL_MAX_SEGMENTS}
                    </Badge>
                  )}
                  {draft.assumedClockOffset > 0 && (
                    <Badge variant="outline">
                      {draft.assumedClockOffset} sem desvio de relógio declarado
                    </Badge>
                  )}
                </div>
                {candidates.isLoading && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    Lendo arquivos de custódia…
                  </p>
                )}
                {candidates.error && (
                  <p className="mt-2 text-xs text-destructive">
                    Não foi possível ler a mídia de custódia:{' '}
                    {candidates.error instanceof Error
                      ? candidates.error.message
                      : 'falha desconhecida'}
                  </p>
                )}
                {!candidates.isLoading && !candidates.error && draft.segments.length === 0 && (
                  <div className="mt-2 space-y-2 text-xs text-muted-foreground">
                    <p className="font-medium text-foreground">
                      Nenhum arquivo com prova válida nesta janela.
                    </p>
                    <p>
                      O selo só aceita gravações que tenham checksum SHA-256, tamanho e carimbo do
                      equipamento registrados em <code>media_assets</code>. Hoje essa tabela está
                      vazia — nenhuma gravação jamais subiu pelo sistema —, então não há o que
                      selar. Estreite a janela ou aguarde a ingestão de clipes.
                    </p>
                  </div>
                )}
                <SealFilePreview assets={candidates.data?.assets ?? []} />
                {skipSummary.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {skipSummary.map(([reason, count]) => (
                      <li key={reason}>
                        {count} arquivo(s) descartado(s): {SEAL_SKIP_LABEL[reason]}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label>Os pixels foram alterados?</Label>
              <RadioGroup
                value={pixelsAltered}
                onValueChange={(value) => setPixelsAltered(value as 'sim' | 'nao')}
                className="flex gap-6"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="nao" id="pixels-nao" />
                  <Label htmlFor="pixels-nao" className="font-normal">
                    Não — cópia fiel dos bytes
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="sim" id="pixels-sim" />
                  <Label htmlFor="pixels-sim" className="font-normal">
                    Sim — houve transformação
                  </Label>
                </div>
              </RadioGroup>
              <p className="text-xs text-muted-foreground">
                Declaração obrigatória: o servidor não assume isso no seu lugar.
              </p>
            </div>

            {pixelsAltered === 'sim' && (
              <div className="space-y-3 rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Transformações aplicadas</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addTransformation}
                    disabled={transformations.length >= 20}
                  >
                    <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
                    Adicionar
                  </Button>
                </div>
                {transformations.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Declare ao menos uma transformação — dizer que alterou os pixels sem dizer como
                    rebaixa o selo.
                  </p>
                )}
                {transformations.map((item) => (
                  <div key={item.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    <Select
                      value={item.kind}
                      onValueChange={(value) =>
                        updateTransformation(item.id, { kind: value as TransformationKind })
                      }
                    >
                      <SelectTrigger aria-label="Tipo de transformação">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TRANSFORMATION_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      value={item.detail}
                      onChange={(e) => updateTransformation(item.id, { detail: e.target.value })}
                      placeholder="O que foi feito"
                      aria-label="Detalhe da transformação"
                      maxLength={200}
                    />
                    <Input
                      value={item.tool}
                      onChange={(e) => updateTransformation(item.id, { tool: e.target.value })}
                      placeholder="Ferramenta e versão"
                      aria-label="Ferramenta da transformação"
                      maxLength={80}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remover transformação"
                      onClick={() =>
                        setTransformations((prev) => prev.filter((t) => t.id !== item.id))
                      }
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {submitError && (
              <Alert variant="destructive">
                <AlertTitle>Selagem recusada</AlertTitle>
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSealing}
              >
                Cancelar
              </Button>
              <Button onClick={() => void handleSubmit()} disabled={!canSubmit}>
                {isSealing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Lock className="mr-2 h-4 w-4" aria-hidden="true" />
                )}
                {isSealing ? 'Selando…' : 'Selar exportação'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * E077 — abrir a gravação arquivada sem sair do selo.
 *
 * Mostra os arquivos que entram na prova (no máximo oito, os primeiros da
 * janela) com um botão "Ver". O desfecho vem de `resolve-media-url`: vídeo
 * quando pronto, aviso de recuperação em curso com a previsão, ou o erro do
 * servidor.
 */
function SealFilePreview({ assets }: { assets: readonly MediaAssetCandidate[] }) {
  const resolver = useResolveMediaUrl();
  const [aberto, setAberto] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResolveMediaUrlResult | null>(null);

  if (assets.length === 0) return null;
  const visiveis = assets.slice(0, 8);

  const ver = async (assetId: string) => {
    setAberto(assetId);
    setResultado(null);
    const r = await resolver
      .mutateAsync(assetId)
      .catch((e: Error) => ({ status: 'error', error: e.message }) as ResolveMediaUrlResult);
    setResultado(r);
  };

  const previsao = (r: ResolveMediaUrlResult | null): string | null => {
    if (!r) return null;
    if (r.status === 'restore_initiated') {
      const h = r.eta_hours ?? 12;
      return `Recuperação pedida. Previsão: ${h < 1 ? Math.max(1, Math.round(h * 60)) + ' min' : Math.round(h) + ' h'}.`;
    }
    if (r.status === 'restore_in_progress') {
      return 'Recuperando do arquivo. A previsão depende da classe pedida; volte em instantes.';
    }
    return null;
  };

  return (
    <div className="mt-3 space-y-2 border-t pt-3">
      <Label className="text-xs">Arquivos desta prova</Label>
      <ul className="max-h-40 space-y-1 overflow-y-auto text-xs">
        {visiveis.map((a) => {
          const ativo = aberto === a.id;
          return (
            <li key={a.id} className="flex items-center justify-between gap-2">
              <span className="truncate text-muted-foreground">
                {formatBytes(Number(a.size_bytes ?? 0))}
                {a.captured_at ? ` · ${new Date(a.captured_at).toLocaleString('pt-BR')}` : ''}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={resolver.isPending && ativo}
                onClick={() => void ver(a.id)}
              >
                {resolver.isPending && ativo ? (
                  <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden="true" />
                ) : null}
                Ver
              </Button>
            </li>
          );
        })}
      </ul>
      {aberto && resultado?.status === 'ready' && (
        <video
          key={resultado.url}
          src={resultado.url}
          controls
          autoPlay
          className="w-full rounded-md border"
        />
      )}
      {aberto && previsao(resultado) && (
        <p className="text-xs text-muted-foreground" role="status">
          {previsao(resultado)}
        </p>
      )}
      {aberto && resultado?.status === 'error' && (
        <p className="text-xs text-destructive" role="alert">
          {resultado.error}
        </p>
      )}
    </div>
  );
}
