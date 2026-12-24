// N-188 — diagnostico de webhook.
//
// O teste de webhook existia so como um botao "Testar" que disparava uma
// notificacao de alerta inteira (e sujava o historico com 'test-<epoch>').
// Aqui o dono testa UMA URL, ve o status HTTP que a receptora devolveu, o
// trecho da resposta e o histórico das últimas entregas reais daquela URL.

import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, RefreshCw, ShieldCheck, ShieldAlert, TestTube, Webhook } from 'lucide-react';
import { toast } from 'sonner';
import {
  descreverStatus,
  getLogs,
  rotuloDoWebhook,
  testarWebhook,
  type EntregaDeWebhook,
  type ResultadoDoTeste,
  type StatusEntrega,
} from '@/services/webhookService';
import type { NotificationConfig } from './types';

interface WebhooksTabProps {
  config: NotificationConfig;
}

const VARIANTE: Record<StatusEntrega, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  delivered: 'default',
  rejected_by_target: 'destructive',
  refused: 'outline',
  error: 'destructive',
};

function formatarData(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('pt-BR');
}

export function WebhooksTab({ config }: WebhooksTabProps) {
  const urls = config.webhook_urls ?? [];
  const [selecionada, setSelecionada] = useState<string>(urls[0] ?? '');
  const [testando, setTestando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoDoTeste | null>(null);
  const [entregas, setEntregas] = useState<EntregaDeWebhook[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);

  useEffect(() => {
    if (!selecionada && urls[0]) setSelecionada(urls[0]);
  }, [urls, selecionada]);

  const carregarHistorico = useCallback(async (url: string) => {
    if (!url) {
      setEntregas([]);
      return;
    }
    setCarregandoHistorico(true);
    try {
      setEntregas(await getLogs(url, { limit: 15 }));
    } catch {
      setEntregas([]);
    } finally {
      setCarregandoHistorico(false);
    }
  }, []);

  useEffect(() => {
    void carregarHistorico(selecionada);
  }, [selecionada, carregarHistorico]);

  const testar = async () => {
    if (!selecionada) return;
    setTestando(true);
    setResultado(null);
    try {
      const r = await testarWebhook(selecionada, 'ping');
      setResultado(r);
      if (r.success) toast.success('Receptora confirmou o recebimento');
      else toast.error(`Receptora não confirmou: ${descreverStatus(r.status)}`);
      await carregarHistorico(selecionada);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Não foi possível testar o webhook');
    } finally {
      setTestando(false);
    }
  };

  if (urls.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Webhook className="h-5 w-5" />
            Webhooks
          </CardTitle>
          <CardDescription>
            Cadastre uma URL de webhook na aba Canais para testar e acompanhar as entregas.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TestTube className="h-5 w-5" />
            Testar entrega
          </CardTitle>
          <CardDescription>
            Envia um evento de teste real, assinado, sem gerar alerta no histórico.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={selecionada} onValueChange={setSelecionada}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Escolha a URL" />
              </SelectTrigger>
              <SelectContent>
                {urls.map((url) => (
                  <SelectItem key={url} value={url}>
                    {rotuloDoWebhook(url)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={testar} disabled={testando || !selecionada}>
              {testando ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <TestTube className="h-4 w-4 mr-2" />
              )}
              Testar
            </Button>
          </div>

          {resultado && (
            <div role="status" className="rounded-lg border p-4 space-y-2 text-sm bg-muted/40">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={VARIANTE[resultado.status]}>
                  {descreverStatus(resultado.status)}
                </Badge>
                {resultado.httpStatus !== null && (
                  <Badge variant="outline">HTTP {resultado.httpStatus}</Badge>
                )}
                <Badge variant="outline">{resultado.duracaoMs} ms</Badge>
                {resultado.assinado ? (
                  <Badge variant="secondary" className="gap-1">
                    <ShieldCheck className="h-3 w-3" /> Assinado
                  </Badge>
                ) : (
                  <Badge variant="outline" className="gap-1">
                    <ShieldAlert className="h-3 w-3" /> Sem assinatura
                  </Badge>
                )}
              </div>
              {resultado.aviso && <p className="text-muted-foreground">{resultado.aviso}</p>}
              {resultado.error && <p className="text-destructive">{resultado.error}</p>}
              {resultado.resposta && (
                <pre className="max-h-32 overflow-auto rounded bg-background p-2 text-xs whitespace-pre-wrap break-all">
                  {resultado.resposta}
                </pre>
              )}
              <p className="text-xs text-muted-foreground break-all">
                Destino: {String(resultado.urlRedigida)}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Últimas entregas</CardTitle>
            <CardDescription>Histórico real desta URL, mais recente primeiro.</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void carregarHistorico(selecionada)}
            disabled={carregandoHistorico}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${carregandoHistorico ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </CardHeader>
        <CardContent>
          {carregandoHistorico && entregas.length === 0 ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : entregas.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Nenhuma entrega registrada para esta URL ainda.
            </p>
          ) : (
            <ul className="divide-y">
              {entregas.map((entrega) => (
                <li key={entrega.id} className="flex flex-wrap items-center gap-2 py-3 text-sm">
                  <Badge variant={VARIANTE[entrega.status]}>
                    {descreverStatus(entrega.status)}
                  </Badge>
                  <span className="text-muted-foreground">{entrega.event}</span>
                  {entrega.httpStatus !== null && (
                    <span className="text-xs text-muted-foreground">HTTP {entrega.httpStatus}</span>
                  )}
                  {entrega.duracaoMs !== null && (
                    <span className="text-xs text-muted-foreground">{entrega.duracaoMs} ms</span>
                  )}
                  {entrega.motivo && (
                    <span className="text-xs text-muted-foreground">{entrega.motivo}</span>
                  )}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {formatarData(entrega.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
