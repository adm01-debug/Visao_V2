import { useCallback, useEffect, useMemo, useState } from 'react';
import { PageContent } from '@/components/layout/MainLayout';
import { PageMeta } from '@/components/PageMeta';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import {
  AlertTriangle,
  Building2,
  Loader2,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import {
  MONITORING_CENTER_POLICY,
  MONITORING_EVENT_KINDS,
  MONITORING_PROVIDERS,
  contactIdForEvent,
} from '@/lib/integrations/monitoringCenter';
import {
  descricaoRecuo,
  horaCurta,
  interpretarEnfileiramento,
  previaQuadro,
  quadroVisivel,
  resumoFila,
  rotuloStatus,
  validarContaCentral,
  varianteStatus,
  type FormularioConta,
} from '@/lib/integrations/monitoringCenterUi';

interface ContaCentral {
  id: string;
  label: string;
  provider: string;
  account_code: string;
  partition_code: string;
  receiver_number: string;
  line_prefix: string;
  endpoint_url: string;
  event_kinds: string[];
  enabled: boolean;
  last_heartbeat_at: string | null;
}

interface Despacho {
  id: string;
  account_id: string;
  event_kind: string;
  contact_code: string;
  qualifier: string;
  zone_code: string;
  status: string;
  attempts: number;
  next_attempt_at: string;
  last_error: string | null;
  created_at: string;
}

const FORM_VAZIO: FormularioConta = {
  label: '',
  provider: 'sigma',
  accountCode: '',
  partitionCode: '00',
  receiverNumber: '1',
  linePrefix: '1',
  endpointUrl: '',
  eventKinds: ['intrusion', 'perimeter', 'camera_offline', 'heartbeat'],
  enabled: true,
};

const FILA_VISIVEL = 30;

export default function MonitoringCentersPage() {
  const { user } = useAuth();
  const [contas, setContas] = useState<ContaCentral[]>([]);
  const [fila, setFila] = useState<Despacho[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<FormularioConta>(FORM_VAZIO);
  const [errosForm, setErrosForm] = useState<string[]>([]);
  const [contaParaRemover, setContaParaRemover] = useState<ContaCentral | null>(null);
  const [contaTeste, setContaTeste] = useState<string>('');
  const [eventoTeste, setEventoTeste] = useState<string>('heartbeat');
  const [sequenciaTeste, setSequenciaTeste] = useState('1');
  const [enviandoTeste, setEnviandoTeste] = useState(false);

  const carregar = useCallback(async () => {
    if (!user) return;
    setCarregando(true);
    const [contasRes, filaRes] = await Promise.all([
      supabase
        .from('monitoring_center_accounts')
        .select('*')
        .order('created_at', { ascending: true }),
      supabase
        .from('monitoring_center_dispatches')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(FILA_VISIVEL),
    ]);
    if (contasRes.error || filaRes.error) {
      const motivo = contasRes.error?.message ?? filaRes.error?.message ?? 'erro desconhecido';
      setErro(motivo);
      toast.error('Nao foi possivel carregar as centrais', { description: motivo });
    } else {
      setErro(null);
    }
    setContas((contasRes.data ?? []) as ContaCentral[]);
    setFila((filaRes.data ?? []) as Despacho[]);
    setCarregando(false);
  }, [user?.id]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (!user || contas.length === 0) return;
    if (!contaTeste || !contas.some((c) => c.id === contaTeste)) {
      setContaTeste(contas[0]?.id ?? '');
    }
  }, [contas, contaTeste, user]);

  const contaSelecionada = useMemo(
    () => contas.find((c) => c.id === contaTeste) ?? null,
    [contas, contaTeste]
  );

  const resumo = useMemo(() => resumoFila(fila, new Date()), [fila]);

  const quadro = useMemo(() => {
    if (!contaSelecionada) return null;
    const sequencia = Number.parseInt(sequenciaTeste, 10);
    return previaQuadro(
      {
        accountCode: contaSelecionada.account_code,
        partitionCode: contaSelecionada.partition_code,
        receiverNumber: contaSelecionada.receiver_number,
        linePrefix: contaSelecionada.line_prefix,
      },
      eventoTeste,
      Number.isFinite(sequencia) && sequencia > 0 ? sequencia : 1,
      new Date()
    );
  }, [contaSelecionada, eventoTeste, sequenciaTeste]);

  const abrirNova = () => {
    setEditandoId(null);
    setForm(FORM_VAZIO);
    setErrosForm([]);
    setDialogoAberto(true);
  };

  const abrirEdicao = (conta: ContaCentral) => {
    setEditandoId(conta.id);
    setForm({
      label: conta.label,
      provider: conta.provider,
      accountCode: conta.account_code,
      partitionCode: conta.partition_code,
      receiverNumber: conta.receiver_number,
      linePrefix: conta.line_prefix,
      endpointUrl: conta.endpoint_url,
      eventKinds: conta.event_kinds,
      enabled: conta.enabled,
    });
    setErrosForm([]);
    setDialogoAberto(true);
  };

  const alternarEvento = (kind: string, marcado: boolean) => {
    setForm((atual) => ({
      ...atual,
      eventKinds: marcado
        ? [...atual.eventKinds, kind]
        : atual.eventKinds.filter((existente) => existente !== kind),
    }));
  };

  const salvar = async () => {
    if (!user) {
      toast.error('Sessao expirada', { description: 'Entre novamente para salvar.' });
      return;
    }
    const validacao = validarContaCentral(form);
    setErrosForm(validacao);
    if (validacao.length > 0) return;

    setSalvando(true);
    const payload = {
      label: form.label.trim(),
      provider: form.provider,
      account_code: form.accountCode.trim().toUpperCase(),
      partition_code: form.partitionCode.trim() || '00',
      receiver_number: form.receiverNumber.trim() || '0',
      line_prefix: form.linePrefix.trim() || '0',
      endpoint_url: form.endpointUrl.trim(),
      event_kinds: form.eventKinds,
    };
    const resposta = editandoId
      ? await supabase.from('monitoring_center_accounts').update(payload).eq('id', editandoId)
      : await supabase
          .from('monitoring_center_accounts')
          .insert({ ...payload, user_id: user.id, enabled: form.enabled });
    setSalvando(false);

    if (resposta.error) {
      toast.error('Falha ao salvar a central', { description: resposta.error.message });
      return;
    }
    toast.success(editandoId ? 'Central atualizada' : 'Central cadastrada');
    setDialogoAberto(false);
    await carregar();
  };

  const alternarConta = async (conta: ContaCentral) => {
    const resposta = await supabase
      .from('monitoring_center_accounts')
      .update({ enabled: !conta.enabled })
      .eq('id', conta.id);
    if (resposta.error) {
      toast.error('Falha ao alterar o estado', { description: resposta.error.message });
      return;
    }
    setContas((atuais) =>
      atuais.map((item) => (item.id === conta.id ? { ...item, enabled: !conta.enabled } : item))
    );
  };

  const remover = async () => {
    if (!contaParaRemover) return;
    const alvo = contaParaRemover;
    setContaParaRemover(null);
    const resposta = await supabase.from('monitoring_center_accounts').delete().eq('id', alvo.id);
    if (resposta.error) {
      toast.error('Falha ao remover', { description: resposta.error.message });
      return;
    }
    toast.success('Central removida');
    await carregar();
  };

  const enviarTeste = async () => {
    if (!contaSelecionada) return;
    setEnviandoTeste(true);
    const { data, error } = await supabase.functions.invoke('monitoring-center-test-event', {
      body: {
        account_id: contaSelecionada.id,
        event_kind: eventoTeste,
        payload: { origem: 'teste_manual' },
      },
    });
    setEnviandoTeste(false);
    if (error) {
      toast.error('Falha ao enfileirar o teste', { description: error.message });
      return;
    }
    const veredito = interpretarEnfileiramento((data as { data?: unknown } | null)?.data);
    if (veredito.enfileirado) {
      toast.success('Evento de teste na fila', { description: veredito.mensagem });
    } else {
      toast.warning('Nada foi enfileirado', { description: veredito.mensagem });
    }
    await carregar();
  };

  const filaComRotulo = useMemo(
    () =>
      fila.map((item) => ({
        ...item,
        contaRotulo:
          contas.find((conta) => conta.id === item.account_id)?.label ?? 'conta removida',
      })),
    [fila, contas]
  );

  return (
    <PageContent className="container mx-auto px-4 py-6">
      <PageMeta
        title="Centrais de Monitoramento"
        description="Cadastre receptoras Sigma, Moni, Commbox e acompanhe a entrega dos eventos no protocolo SIA DC-09 / Contact ID."
      />

      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Building2 className="h-8 w-8 text-primary" />
            Centrais de Monitoramento
          </h1>
          <p className="text-muted-foreground mt-1">
            Cada evento de seguranca vira um quadro Contact ID entregue a sua receptora, com recuo
            progressivo e prazo final.
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="gap-1">
            <Radio className="h-3 w-3" /> {resumo.pendentes} na fila
          </Badge>
          <Badge variant="outline" className="gap-1">
            {resumo.entregues} entregues
          </Badge>
          <Button variant="outline" size="sm" onClick={() => void carregar()} disabled={carregando}>
            <RefreshCw className={carregando ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Atualizar
          </Button>
          <Button size="sm" onClick={abrirNova}>
            <Plus className="h-4 w-4" /> Nova central
          </Button>
        </div>
      </div>

      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Como a entrega acontece</AlertTitle>
        <AlertDescription>
          Os eventos entram na fila por <code>enqueue_monitoring_center_event</code> e a rotina do
          banco (<code>monitoring-center-dispatch-every-minute</code>) chama o worker a cada minuto.
          A politica do banco limita a {MONITORING_CENTER_POLICY.maxAttempts} tentativas, recuo de{' '}
          {MONITORING_CENTER_POLICY.baseBackoffSeconds} s dobrando ate{' '}
          {MONITORING_CENTER_POLICY.maxBackoffSeconds} s, e descarta o evento depois de{' '}
          {Math.round(MONITORING_CENTER_POLICY.deadlineSeconds / 60)} min.
        </AlertDescription>
      </Alert>

      {erro && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Nao foi possivel ler as centrais</AlertTitle>
          <AlertDescription>
            {erro}. Verifique se as migrations de centrais de monitoramento foram aplicadas.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Centrais cadastradas</CardTitle>
          <CardDescription>
            Conta, particao e endpoint usados para montar o quadro DC-09 de cada evento.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {carregando ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando centrais...
            </div>
          ) : contas.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <Building2 className="h-10 w-10 mx-auto text-muted-foreground" />
              <p className="text-muted-foreground">
                Nenhuma central cadastrada. Sem uma receptora, os eventos de panico e invasao ficam
                apenas no sistema.
              </p>
              <Button onClick={abrirNova}>
                <Plus className="h-4 w-4" /> Cadastrar a primeira central
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {contas.map((conta) => (
                <div
                  key={conta.id}
                  className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium truncate">{conta.label}</p>
                      <Badge variant="outline">{conta.provider.toUpperCase()}</Badge>
                      <Badge variant="secondary" className="font-mono">
                        #{conta.account_code}
                      </Badge>
                      {conta.enabled ? (
                        <Badge variant="default">Ativa</Badge>
                      ) : (
                        <Badge variant="outline">Desligada</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-1">
                      {conta.endpoint_url}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {conta.event_kinds.length} evento(s) monitorado(s) - ultimo heartbeat:{' '}
                      {horaCurta(conta.last_heartbeat_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={conta.enabled}
                      onCheckedChange={() => void alternarConta(conta)}
                      aria-label={`Ativar central ${conta.label}`}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setContaTeste(conta.id);
                        setEventoTeste('heartbeat');
                        setSequenciaTeste('1');
                      }}
                    >
                      <Send className="h-4 w-4" /> Testar
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => abrirEdicao(conta)}>
                      <Pencil className="h-4 w-4" /> Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setContaParaRemover(conta)}
                      aria-label={`Remover central ${conta.label}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Teste de entrega</CardTitle>
          <CardDescription>
            Mostra o quadro exato que a receptora vai receber antes de colocar o evento na fila.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!contaSelecionada ? (
            <p className="text-sm text-muted-foreground">
              Cadastre uma central para ver a previa do protocolo.
            </p>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1">
                  <Label htmlFor="teste-conta">Central</Label>
                  <Select value={contaTeste} onValueChange={setContaTeste}>
                    <SelectTrigger id="teste-conta">
                      <SelectValue placeholder="Escolha a central" />
                    </SelectTrigger>
                    <SelectContent>
                      {contas.map((conta) => (
                        <SelectItem key={conta.id} value={conta.id}>
                          {conta.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="teste-evento">Evento</Label>
                  <Select value={eventoTeste} onValueChange={setEventoTeste}>
                    <SelectTrigger id="teste-evento">
                      <SelectValue placeholder="Escolha o evento" />
                    </SelectTrigger>
                    <SelectContent>
                      {MONITORING_EVENT_KINDS.map((kind) => (
                        <SelectItem key={kind} value={kind}>
                          {kind} ({contactIdForEvent(kind)?.code ?? '---'})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="teste-sequencia">Sequencia</Label>
                  <Input
                    id="teste-sequencia"
                    inputMode="numeric"
                    value={sequenciaTeste}
                    onChange={(event) => setSequenciaTeste(event.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Quadro DC-09</Label>
                <pre className="rounded-md border bg-muted p-3 text-xs overflow-x-auto whitespace-pre-wrap break-all">
                  {quadro ? quadroVisivel(quadro) : 'Evento sem codigo Contact ID mapeado.'}
                </pre>
              </div>

              <Button onClick={() => void enviarTeste()} disabled={enviandoTeste}>
                {enviandoTeste ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Enfileirar evento de teste
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fila de despachos</CardTitle>
          <CardDescription>
            Ultimos {FILA_VISIVEL} eventos. {resumo.atrasados} vencido(s)
            {resumo.proximaTentativaIso
              ? ` - proxima tentativa ${horaCurta(resumo.proximaTentativaIso)}`
              : ' - nada agendado'}
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          {carregando ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Carregando fila...
            </div>
          ) : filaComRotulo.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhum despacho registrado. Use o teste acima para validar a receptora.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Evento</th>
                    <th className="py-2 pr-3 font-medium">Central</th>
                    <th className="py-2 pr-3 font-medium">Codigo</th>
                    <th className="py-2 pr-3 font-medium">Estado</th>
                    <th className="py-2 pr-3 font-medium">Tentativas</th>
                    <th className="py-2 pr-3 font-medium">Proxima</th>
                    <th className="py-2 font-medium">Ultimo erro</th>
                  </tr>
                </thead>
                <tbody>
                  {filaComRotulo.map((item) => (
                    <tr key={item.id} className="border-t align-top">
                      <td className="py-2 pr-3">{item.event_kind}</td>
                      <td className="py-2 pr-3">{item.contaRotulo}</td>
                      <td className="py-2 pr-3 font-mono">
                        {item.qualifier}
                        {item.contact_code} zona {item.zone_code}
                      </td>
                      <td className="py-2 pr-3">
                        <Badge variant={varianteStatus(item.status)}>
                          {rotuloStatus(item.status)}
                        </Badge>
                      </td>
                      <td className="py-2 pr-3">
                        {item.attempts}/{MONITORING_CENTER_POLICY.maxAttempts}
                        {item.status === 'failed' || item.status === 'pending'
                          ? ` (recuo ${descricaoRecuo(Math.max(1, item.attempts))})`
                          : ''}
                      </td>
                      <td className="py-2 pr-3">{horaCurta(item.next_attempt_at)}</td>
                      <td className="py-2 text-xs text-destructive max-w-[16rem] break-words">
                        {item.last_error ?? '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogoAberto} onOpenChange={setDialogoAberto}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editandoId ? 'Editar central' : 'Nova central'}</DialogTitle>
            <DialogDescription>
              O endpoint pode incluir usuario e senha na URL quando a receptora exigir.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="conta-label">Nome *</Label>
                <Input
                  id="conta-label"
                  value={form.label}
                  onChange={(event) => setForm({ ...form, label: event.target.value })}
                  placeholder="Sigma matriz"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="conta-provider">Receptora *</Label>
                <Select
                  value={form.provider}
                  onValueChange={(valor) => setForm({ ...form, provider: valor })}
                >
                  <SelectTrigger id="conta-provider">
                    <SelectValue placeholder="Escolha a receptora" />
                  </SelectTrigger>
                  <SelectContent>
                    {MONITORING_PROVIDERS.map((provider) => (
                      <SelectItem key={provider} value={provider}>
                        {provider.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-4">
              <div className="space-y-1">
                <Label htmlFor="conta-code">Conta (hex) *</Label>
                <Input
                  id="conta-code"
                  value={form.accountCode}
                  onChange={(event) => setForm({ ...form, accountCode: event.target.value })}
                  placeholder="1A2B"
                  maxLength={6}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="conta-particao">Particao</Label>
                <Input
                  id="conta-particao"
                  value={form.partitionCode}
                  onChange={(event) => setForm({ ...form, partitionCode: event.target.value })}
                  maxLength={2}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="conta-receptora">Receptora</Label>
                <Input
                  id="conta-receptora"
                  value={form.receiverNumber}
                  onChange={(event) => setForm({ ...form, receiverNumber: event.target.value })}
                  maxLength={6}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="conta-linha">Linha</Label>
                <Input
                  id="conta-linha"
                  value={form.linePrefix}
                  onChange={(event) => setForm({ ...form, linePrefix: event.target.value })}
                  maxLength={6}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="conta-endpoint">Endpoint de entrega *</Label>
              <Input
                id="conta-endpoint"
                value={form.endpointUrl}
                onChange={(event) => setForm({ ...form, endpointUrl: event.target.value })}
                placeholder="https://sua-receptora/dc09"
              />
            </div>

            <div className="space-y-2">
              <Label>Eventos despachados *</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {MONITORING_EVENT_KINDS.map((kind) => {
                  const mapeamento = contactIdForEvent(kind);
                  return (
                    <label key={kind} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={form.eventKinds.includes(kind)}
                        onCheckedChange={(marcado) => alternarEvento(kind, marcado === true)}
                      />
                      <span className="flex-1">{kind}</span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {mapeamento?.qualifier}
                        {mapeamento?.code}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="conta-ativa"
                checked={form.enabled}
                onCheckedChange={(valor) => setForm({ ...form, enabled: valor })}
                disabled={Boolean(editandoId)}
              />
              <Label htmlFor="conta-ativa">Ativa (desligar suspende novos despachos)</Label>
            </div>

            {errosForm.length > 0 && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Corrija antes de salvar</AlertTitle>
                <AlertDescription>
                  <ul className="list-disc pl-4 space-y-1">
                    {errosForm.map((mensagem) => (
                      <li key={mensagem}>{mensagem}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogoAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void salvar()} disabled={salvando}>
              {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {editandoId ? 'Salvar alteracoes' : 'Cadastrar central'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(contaParaRemover)}
        onOpenChange={(aberto) => {
          if (!aberto) setContaParaRemover(null);
        }}
        title="Remover central"
        description={`A central ${contaParaRemover?.label ?? ''} deixa de receber eventos. Os despachos ja entregues ficam no historico; os pendentes dela param de ser entregues.`}
        confirmLabel="Remover"
        cancelLabel="Cancelar"
        variant="destructive"
        onConfirm={() => void remover()}
      />
    </PageContent>
  );
}
