/**
 * N-084 (Onda 192) — emissão de link efêmero e assinado.
 *
 * O link não aponta para arquivo em balde: aponta para a edge `evidence-share`,
 * que reconfere o selo no servidor antes de entregar. Por isso o formulário
 * pede o destinatário — é a marca d'água nominal de quem recebe.
 */

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Copy, Link2, Loader2, TriangleAlert } from 'lucide-react';

export interface ShareLinkIssued {
  readonly id: string;
  readonly url: string;
  readonly token: string;
  readonly expiresAt: string;
  readonly maxUses: number;
  readonly recipientLabel: string;
}

export type ShareLinkResult = { ok: true; link: ShareLinkIssued } | { ok: false; message: string };

export interface EvidenceShareDialogProps {
  readonly open: boolean;
  readonly exportId: string | null;
  readonly onOpenChange: (open: boolean) => void;
  readonly onIssue: (input: {
    exportId: string;
    recipientLabel: string;
    purpose: string | null;
    ttlMinutes: number;
    maxUses: number;
  }) => Promise<ShareLinkResult>;
}

const TTL_OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 60, label: '1 hora' },
  { value: 24 * 60, label: '24 horas' },
  { value: 7 * 24 * 60, label: '7 dias' },
];

const USE_OPTIONS: readonly number[] = [1, 3, 10];

export function EvidenceShareDialog({
  open,
  exportId,
  onOpenChange,
  onIssue,
}: EvidenceShareDialogProps) {
  const [recipientLabel, setRecipientLabel] = useState('');
  const [purpose, setPurpose] = useState('');
  const [ttlMinutes, setTtlMinutes] = useState(24 * 60);
  const [maxUses, setMaxUses] = useState(3);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<ShareLinkIssued | null>(null);
  const [copied, setCopied] = useState(false);

  const reset = () => {
    setRecipientLabel('');
    setPurpose('');
    setTtlMinutes(24 * 60);
    setMaxUses(3);
    setError(null);
    setIssued(null);
    setCopied(false);
    setIsSubmitting(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSubmit = async () => {
    if (!exportId) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const result = await onIssue({
        exportId,
        recipientLabel: recipientLabel.trim(),
        purpose: purpose.trim() || null,
        ttlMinutes,
        maxUses,
      });
      if (result.ok) {
        setIssued(result.link);
      } else {
        setError(result.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!issued) return;
    try {
      await navigator.clipboard.writeText(issued.url);
      setCopied(true);
    } catch {
      setError('O navegador não permitiu copiar. Selecione o endereço e copie manualmente.');
    }
  };

  const canSubmit = recipientLabel.trim().length >= 2 && !isSubmitting;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5 text-primary" aria-hidden="true" />
            Compartilhar com link efêmero
          </DialogTitle>
          <DialogDescription>
            O link expira e pode ser revogado a qualquer momento. Quem abrir recebe o dossiê com
            marca d'água nominal — o selo do manifesto é reconferido no servidor antes da entrega.
          </DialogDescription>
        </DialogHeader>

        {issued ? (
          <div className="space-y-4">
            <Alert>
              <TriangleAlert className="h-4 w-4" aria-hidden="true" />
              <AlertDescription>
                O endereço abaixo aparece uma única vez e não pode ser recuperado. Guarde ou envie
                agora.
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Label htmlFor="share-url">Endereço do link</Label>
              <Input
                id="share-url"
                readOnly
                value={issued.url}
                onFocus={(e) => e.target.select()}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge variant="outline">Destinatário: {issued.recipientLabel}</Badge>
              <Badge variant="outline">
                Expira em {new Date(issued.expiresAt).toLocaleString('pt-BR')}
              </Badge>
              <Badge variant="outline">
                {issued.maxUses} {issued.maxUses === 1 ? 'acesso' : 'acessos'}
              </Badge>
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => handleOpenChange(false)}>
                Fechar
              </Button>
              <Button onClick={handleCopy}>
                <Copy className="mr-1 h-4 w-4" aria-hidden="true" />
                {copied ? 'Copiado' : 'Copiar link'}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="share-recipient">Quem vai receber</Label>
              <Input
                id="share-recipient"
                value={recipientLabel}
                onChange={(e) => setRecipientLabel(e.target.value)}
                placeholder="Ex.: Escritório Silva Advogados — Dra. Ana"
                maxLength={120}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Vira a marca d'água da cópia entregue. Não invente: é a identificação que a prova
                vai carregar.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="share-purpose">Finalidade (opcional)</Label>
              <Input
                id="share-purpose"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Ex.: instrução do processo 0000-00"
                maxLength={500}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="share-ttl">Validade</Label>
                <select
                  id="share-ttl"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={ttlMinutes}
                  onChange={(e) => setTtlMinutes(Number(e.target.value))}
                >
                  {TTL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="share-uses">Acessos permitidos</Label>
                <select
                  id="share-uses"
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={maxUses}
                  onChange={(e) => setMaxUses(Number(e.target.value))}
                >
                  {USE_OPTIONS.map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'acesso' : 'acessos'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => handleOpenChange(false)}>
                Cancelar
              </Button>
              <Button onClick={handleSubmit} disabled={!canSubmit}>
                {isSubmitting && (
                  <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                Emitir link
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
