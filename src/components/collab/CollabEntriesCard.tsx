import { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Eye, ScanLine, Share2, ShieldAlert } from 'lucide-react';
import {
  ENTRY_STATE_LABEL,
  countActiveEntries,
  describeRemaining,
  entrySeverityLabel,
  entryState,
  type SharedEntryRow,
} from '@/lib/collab/collabEntriesView';
import type { CollabEntry, CollabSighting } from '@/hooks/useCollabEntries';

const ACTIVE_QUOTA = 5000;

const STATE_VARIANT = {
  active: 'default',
  revoked: 'outline',
  expired: 'secondary',
} as const;

export interface CollabEntriesCardProps {
  entries: CollabEntry[];
  sightings: CollabSighting[];
  entriesLoading: boolean;
  sightingsLoading: boolean;
  shareableOrgIds: string[];
  orgNameById: Map<string, string>;
  viewerOrgIds: string[];
  networkId: string | null;
  isBusy: boolean;
  onShare: (input: {
    networkId: string;
    orgId: string;
    plate: string;
    severity: number;
    reason: string;
    ttlDays: number | null;
  }) => void;
  onRevoke: (input: { entryId: string; orgId: string; networkId: string }) => void;
}

/**
 * Onda 127 — o pedaço que faltava da rede colaborativa: compartilhar a placa e
 * ver os cruzamentos. A tela não conhece a placa alheia (o banco guarda só o
 * hash), então nenhuma coluna aqui expõe placa de outra organização.
 */
export function CollabEntriesCard({
  entries,
  sightings,
  entriesLoading,
  sightingsLoading,
  shareableOrgIds,
  orgNameById,
  viewerOrgIds,
  networkId,
  isBusy,
  onShare,
  onRevoke,
}: CollabEntriesCardProps) {
  const [orgId, setOrgId] = useState<string>(shareableOrgIds[0] ?? '');
  const [plate, setPlate] = useState('');
  const [severity, setSeverity] = useState('3');
  const [reason, setReason] = useState('');
  const [ttlDays, setTtlDays] = useState('default');
  const [pendingRevoke, setPendingRevoke] = useState<CollabEntry | null>(null);

  const effectiveOrgId = orgId || shareableOrgIds[0] || '';
  const activeCount = useMemo(() => countActiveEntries(entries as SharedEntryRow[]), [entries]);
  const canSubmit =
    !!networkId &&
    !!effectiveOrgId &&
    plate.trim().length === 7 &&
    reason.trim().length > 0 &&
    !isBusy;

  const orgLabel = (id: string) => orgNameById.get(id) ?? 'Organização';

  const submit = () => {
    if (!canSubmit || !networkId) return;
    onShare({
      networkId,
      orgId: effectiveOrgId,
      plate: plate.trim().toUpperCase(),
      severity: Number(severity),
      reason: reason.trim(),
      ttlDays: ttlDays === 'default' ? null : Number(ttlDays),
    });
    setPlate('');
    setReason('');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Share2 className="h-4 w-4" aria-hidden="true" />
          Placas compartilhadas
        </CardTitle>
        <CardDescription>
          Ao compartilhar, a placa vira um código irreversível antes de sair da sua organização. As
          demais só sabem que <em>alguma</em> placa da rede foi lida — nunca qual, a menos que a
          câmera delas também leia a mesma placa e o cruzamento seja confirmado.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {shareableOrgIds.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhuma organização sua está ativa nesta rede. Aceite o convite em Participantes para
            poder compartilhar placas.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-12 md:items-end">
            {shareableOrgIds.length > 1 && (
              <div className="md:col-span-3 space-y-1">
                <Label htmlFor="collab-entry-org">Organização</Label>
                <Select value={effectiveOrgId} onValueChange={setOrgId}>
                  <SelectTrigger id="collab-entry-org" aria-label="Organização que compartilha">
                    <SelectValue placeholder="Escolha a organização" />
                  </SelectTrigger>
                  <SelectContent>
                    {shareableOrgIds.map((id) => (
                      <SelectItem key={id} value={id}>
                        {orgLabel(id)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="md:col-span-3 space-y-1">
              <Label htmlFor="collab-entry-plate">Placa</Label>
              <Input
                id="collab-entry-plate"
                value={plate}
                onChange={(event) => setPlate(event.target.value.toUpperCase().slice(0, 7))}
                placeholder="ABC1D23"
                maxLength={7}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <Label htmlFor="collab-entry-severity">Severidade</Label>
              <Select value={severity} onValueChange={setSeverity}>
                <SelectTrigger id="collab-entry-severity" aria-label="Severidade do alerta">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2, 3, 4, 5].map((level) => (
                    <SelectItem key={level} value={String(level)}>
                      {entrySeverityLabel(level)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2 space-y-1">
              <Label htmlFor="collab-entry-ttl">Validade</Label>
              <Select value={ttlDays} onValueChange={setTtlDays}>
                <SelectTrigger id="collab-entry-ttl" aria-label="Validade do compartilhamento">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Padrão da rede</SelectItem>
                  <SelectItem value="30">30 dias</SelectItem>
                  <SelectItem value="90">90 dias</SelectItem>
                  <SelectItem value="180">180 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-12 space-y-1">
              <Label htmlFor="collab-entry-reason">Motivo</Label>
              <div className="flex flex-col gap-2 md:flex-row">
                <Input
                  id="collab-entry-reason"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="Ex.: veículo envolvido em furto no pátio"
                  maxLength={280}
                />
                <Button type="button" onClick={submit} disabled={!canSubmit} className="md:w-40">
                  <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Compartilhar
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">Placas da sua organização nesta rede</h3>
            <Badge variant="outline">
              {activeCount} ativa{activeCount === 1 ? '' : 's'} de {ACTIVE_QUOTA} permitidas
            </Badge>
          </div>
          {entriesLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma placa compartilhada ainda. O histórico abaixo guarda o motivo e a validade de
              cada envio, e a revogação é imediata.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Severidade</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Validade</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry) => {
                    const state = entryState(entry);
                    return (
                      <TableRow key={entry.id}>
                        <TableCell>
                          <Badge variant={state === 'revoked' ? 'outline' : 'secondary'}>
                            {entrySeverityLabel(entry.severity)}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[320px] truncate" title={entry.reason}>
                          {entry.reason}
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATE_VARIANT[state]}>{ENTRY_STATE_LABEL[state]}</Badge>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {state === 'active'
                            ? `vence em ${describeRemaining(entry.expires_at)}`
                            : '—'}
                        </TableCell>
                        <TableCell className="text-right">
                          {state === 'active' ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy || !networkId}
                              onClick={() => setPendingRevoke(entry)}
                            >
                              Revogar
                            </Button>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <ScanLine className="h-4 w-4" aria-hidden="true" />
            Avistamentos cruzados
          </h3>
          <p className="text-sm text-muted-foreground">
            Cruzamentos confirmados pela rede: leituras de placa que bateram com o acervo de outra
            organização, e leituras suas que bateram com o acervo delas.
          </p>
          {sightingsLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : sightings.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum cruzamento registrado. Eles aparecem aqui quando uma câmera da rede lê uma
              placa compartilhada com confiança suficiente.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Direção</TableHead>
                    <TableHead>Organização</TableHead>
                    <TableHead>Severidade</TableHead>
                    <TableHead>Confiança</TableHead>
                    <TableHead>Quando</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sightings.map((sighting) => {
                    const received = viewerOrgIds.includes(sighting.owner_org_id);
                    const counterpart = received ? sighting.reader_org_id : sighting.owner_org_id;
                    return (
                      <TableRow key={sighting.id}>
                        <TableCell>
                          <Badge variant={received ? 'destructive' : 'outline'}>
                            <Eye className="mr-1 h-3 w-3" aria-hidden="true" />
                            {received ? 'Alguém leu sua placa' : 'Você leu placa da rede'}
                          </Badge>
                        </TableCell>
                        <TableCell>{orgLabel(counterpart)}</TableCell>
                        <TableCell>{entrySeverityLabel(sighting.severity)}</TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {sighting.confidence === null
                            ? '—'
                            : `${Math.round(Number(sighting.confidence) * 100)}%`}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {new Date(sighting.matched_at).toLocaleString('pt-BR')}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Revogar retira a placa do acervo na hora; avistamentos já registrados continuam na trilha
          de auditoria porque apagar prova é justamente o que a rede não permite.
        </p>
      </CardContent>

      <AlertDialog
        open={pendingRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRevoke(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revogar este compartilhamento?</AlertDialogTitle>
            <AlertDialogDescription>
              A placa deixa de ser cruzada por todas as organizações da rede. Os avistamentos já
              registrados permanecem na auditoria.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!pendingRevoke || !networkId) return;
                onRevoke({
                  entryId: pendingRevoke.id,
                  orgId: pendingRevoke.owner_org_id,
                  networkId,
                });
                setPendingRevoke(null);
              }}
            >
              Revogar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
