/**
 * N-084 (Onda 192) — recebimento de link efêmero de exportação probatória.
 *
 * Esta página é pública de propósito: quem recebe o link não tem conta. A
 * autorização não é a sessão — é o token assinado, validado e consumido no
 * servidor (`evidence-share`, verbo `redeem`).
 *
 * A marca d'água é aplicada aqui, no que o destinatário vê e baixa: nome de
 * quem recebeu, quando e quantos usos restam. Ela não toca no manifesto —
 * `transformations` entra no `rootHash` e escrever ali invalidaria o selo.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { PageMeta } from '@/components/PageMeta';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, Link2Off, Loader2, ShieldCheck, ShieldX } from 'lucide-react';
import {
  buildDossier,
  dossierFileName,
  serializeDossier,
  verifyDossier,
  type CustodyDossier,
} from '@/lib/evidence/custodyDossier';
import { describeVerdict, type CustodyManifest } from '@/lib/evidence/custodyManifest';

interface RedeemPayload {
  readonly export_id: string;
  readonly sealed_at: string;
  readonly manifest: CustodyManifest;
  readonly watermark: {
    readonly recipient: string | null;
    readonly redeemed_at_utc: string;
    readonly remaining_uses: number | null;
    readonly notice: string;
  };
  readonly issued_at_utc: string;
  readonly source_system: string;
}

type State =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error'; readonly message: string }
  | {
      readonly kind: 'ready';
      readonly payload: RedeemPayload;
      readonly dossier: CustodyDossier;
      readonly intact: boolean;
      readonly brokenAt: number | null;
    };

function errorMessage(code: string, detail?: string): string {
  switch (code) {
    case 'link_unusable':
      return 'Este link expirou, foi revogado ou já atingiu o número de acessos permitido.';
    case 'invalid_link':
      return 'O endereço não corresponde a um link válido. Confira se copiou por inteiro.';
    case 'seal_broken':
      return 'A exportação guardada não confere com o próprio selo. O material não pode ser entregue.';
    case 'export_not_found':
      return 'A exportação deste link não existe mais no registro.';
    case 'sharing_disabled':
      return 'O compartilhamento está desativado neste servidor.';
    default:
      return detail ? `Não foi possível abrir o link: ${detail}` : 'Não foi possível abrir o link.';
  }
}

function triggerDownload(content: string, fileName: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function EvidenceSharePage() {
  const { token } = useParams<{ token: string }>();
  const [state, setState] = useState<State>({ kind: 'loading' });

  const redeem = useCallback(async (linkToken: string) => {
    setState({ kind: 'loading' });
    try {
      const { data, error } = await supabase.functions.invoke('evidence-share', {
        body: { action: 'redeem', token: linkToken },
      });

      if (error) {
        let code = 'unknown';
        let detail: string | undefined;
        const ctx = (error as { context?: { json?: () => Promise<unknown> } }).context;
        if (ctx && typeof ctx.json === 'function') {
          try {
            const body = (await ctx.json()) as { error?: string; detail?: string };
            code = body.error ?? code;
            detail = body.detail;
          } catch {
            /* corpo não-JSON: fica a mensagem genérica */
          }
        }
        setState({ kind: 'error', message: errorMessage(code, detail) });
        return;
      }

      const payload = data as RedeemPayload;
      const dossier = buildDossier(payload.manifest, {
        issuedAtUtc: payload.issued_at_utc,
        issuedBy: payload.watermark.recipient ?? 'link efêmero',
        sourceSystem: payload.source_system,
      });
      const verification = await verifyDossier(dossier);
      setState({
        kind: 'ready',
        payload,
        dossier,
        intact: verification.chain.intact,
        brokenAt: verification.chain.firstBrokenIndex,
      });
    } catch (e) {
      setState({
        kind: 'error',
        message: `Falha inesperada ao abrir o link: ${String(e)}`,
      });
    }
  }, []);

  useEffect(() => {
    if (token) void redeem(token);
    else setState({ kind: 'error', message: 'Endereço sem token de compartilhamento.' });
  }, [token, redeem]);

  const handleDownload = () => {
    if (state.kind !== 'ready') return;
    triggerDownload(serializeDossier(state.dossier), dossierFileName(state.dossier));
  };

  const watermarkText = useMemo(() => {
    if (state.kind !== 'ready') return null;
    const { watermark } = state.payload;
    return `Emitido para ${watermark.recipient ?? 'destinatário não identificado'} em ${new Date(
      watermark.redeemed_at_utc
    ).toLocaleString('pt-BR')}`;
  }, [state]);

  return (
    <div className="mb-mobile-nav relative mx-auto min-h-screen max-w-3xl space-y-6 p-4 pt-10 md:p-8">
      <PageMeta
        title="Cópia compartilhada | VISÃO"
        description="Cópia nominal de exportação de vídeo selada, entregue por link efêmero."
      />

      {watermarkText && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center"
        >
          <span className="rotate-[-30deg] text-center text-4xl font-bold tracking-widest text-muted-foreground/10 md:text-6xl">
            CÓPIA NOMINAL
            <br />
            <span className="text-lg md:text-2xl">{watermarkText}</span>
          </span>
        </div>
      )}

      <header className="relative z-10 space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
          Cópia compartilhada de exportação
        </h1>
        <p className="text-sm text-muted-foreground">
          Este link é efêmero e assinado. A cópia leva o nome de quem recebeu — não é material
          anônimo.
        </p>
      </header>

      {state.kind === 'loading' && (
        <Card className="relative z-10">
          <CardContent className="flex items-center gap-3 p-6 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Abrindo o link e reconferindo o selo no servidor…
          </CardContent>
        </Card>
      )}

      {state.kind === 'error' && (
        <Alert variant="destructive" className="relative z-10">
          <Link2Off className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Link não utilizável</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      {state.kind === 'ready' && (
        <>
          <Alert variant={state.intact ? 'default' : 'destructive'} className="relative z-10">
            {state.intact ? (
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ShieldX className="h-4 w-4" aria-hidden="true" />
            )}
            <AlertTitle>{state.intact ? 'Selo íntegro' : 'Selo não confere'}</AlertTitle>
            <AlertDescription>
              {state.intact
                ? 'A corrente de custódia foi recalculada nesta página e confere com o selo do servidor.'
                : `A corrente diverge a partir do item ${
                    state.brokenAt === null ? 'desconhecido' : state.brokenAt + 1
                  }. Não use este material como prova.`}
            </AlertDescription>
          </Alert>

          <Card className="relative z-10">
            <CardHeader>
              <CardTitle className="text-lg">Dados da exportação</CardTitle>
              <CardDescription>{state.payload.watermark.notice}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-muted-foreground">Identificador</dt>
                  <dd className="font-mono text-xs break-all">{state.payload.export_id}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Selada em</dt>
                  <dd>{new Date(state.payload.sealed_at).toLocaleString('pt-BR')}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Veredito do material</dt>
                  <dd>{describeVerdict(state.payload.manifest.assessment.level)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Hash raiz</dt>
                  <dd className="font-mono text-xs break-all">
                    {state.payload.manifest.rootHash.slice(0, 32)}…
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">
                  Destinatário: {state.payload.watermark.recipient ?? 'não informado'}
                </Badge>
                {state.payload.watermark.remaining_uses !== null && (
                  <Badge variant="outline">
                    Usos restantes: {state.payload.watermark.remaining_uses}
                  </Badge>
                )}
                <Badge variant="outline">{statusLabel(state.intact)}</Badge>
              </div>

              <Button onClick={handleDownload} disabled={!state.intact}>
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
                Baixar cópia para conferência
              </Button>
              {!state.intact && (
                <p className="text-xs text-destructive">
                  O download fica bloqueado enquanto o selo não conferir.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function statusLabel(intact: boolean): string {
  return intact ? 'Conferido nesta página' : 'Não conferido';
}
