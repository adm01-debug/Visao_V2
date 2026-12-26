import { useState, useCallback, useEffect } from 'react';
import { Shield, Smartphone, Loader2, CheckCircle2, QrCode, Trash2, PlusCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface FatorVerificado {
  id: string;
  friendlyName?: string;
  createdAt?: string;
  lastChallengedAt?: string | null;
}

function dataCurta(iso?: string | null): string {
  if (!iso) return 'sem uso registrado';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'sem uso registrado';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function SecurityMFAPanel() {
  const [loading, setLoading] = useState(false);
  const [carregandoFatores, setCarregandoFatores] = useState(true);
  const [fatores, setFatores] = useState<FatorVerificado[]>([]);
  const [step, setTabStep] = useState<'list' | 'enrolling' | 'verified'>('list');
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [nomeNovo, setNomeNovo] = useState('');
  const [confirmandoRemocao, setConfirmandoRemocao] = useState<string | null>(null);

  // Lista os fatores reais da conta (inclui limpar cadastro interrompido:
  // um fator nao verificado e descartado antes de mostrar a lista).
  const carregarFatores = useCallback(async () => {
    setCarregandoFatores(true);
    try {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (error) throw error;
      const naoVerificados = (data?.all ?? []).filter((f) => f.status !== 'verified');
      for (const f of naoVerificados) {
        await supabase.auth.mfa.unenroll({ factorId: f.id }).catch(() => undefined);
      }
      const verificados = (data?.totp ?? [])
        .filter((f) => f.status === 'verified')
        .map((f) => ({
          id: f.id,
          friendlyName: f.friendly_name ?? undefined,
          createdAt: f.created_at ?? undefined,
          lastChallengedAt: f.last_challenged_at ?? null,
        }));
      setFatores(verificados);
    } catch (err) {
      toast.error(
        'Nao foi possivel ler os fatores de verificacao: ' +
          (err instanceof Error ? err.message : String(err))
      );
    } finally {
      setCarregandoFatores(false);
    }
  }, []);

  useEffect(() => {
    void carregarFatores();
  }, [carregarFatores]);

  const enrollMFA = useCallback(async () => {
    setLoading(true);
    try {
      const nome = nomeNovo.trim();
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: nome || `Aplicativo ${fatores.length + 1}`,
      });
      if (error) throw error;

      setFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setVerifyCode('');
      setTabStep('enrolling');
      toast.success('MFA iniciado');
    } catch (err) {
      toast.error('Erro ao iniciar MFA: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  }, [fatores.length, nomeNovo]);

  const verifyMFA = useCallback(async () => {
    if (!factorId) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: verifyCode,
      });
      if (error) throw error;

      setFactorId(null);
      setQrCode(null);
      setVerifyCode('');
      setNomeNovo('');
      setTabStep('verified');
      toast.success('MFA ativado com sucesso!');
      await carregarFatores();
    } catch {
      toast.error('Codigo invalido ou erro na verificacao');
    } finally {
      setLoading(false);
    }
  }, [factorId, verifyCode, carregarFatores]);

  const removerFator = useCallback(
    async (id: string) => {
      setLoading(true);
      try {
        const { error } = await supabase.auth.mfa.unenroll({ factorId: id });
        if (error) throw error;
        toast.success('Fator removido');
        setConfirmandoRemocao(null);
        const { data } = await supabase.auth.mfa.listFactors();
        const restantes = (data?.totp ?? []).filter(
          (f) => f.status === 'verified' && f.id !== id
        );
        // O nivel AAL2 so continua valido enquanto a conta tiver ao menos um
        // fator verificado; sem nenhum, o proximo login volta a pedir so a senha.
        if (restantes.length === 0) {
          toast.info('Sua conta ficou sem segundo fator. Ative outro para manter a protecao.');
        }
        await carregarFatores();
      } catch (err) {
        toast.error('Erro ao remover: ' + (err instanceof Error ? err.message : String(err)));
      } finally {
        setLoading(false);
      }
    },
    [carregarFatores]
  );

  const ativo = fatores.length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-primary" />
          Autenticacao Multifator (MFA)
        </CardTitle>
        <CardDescription>
          Aumente a seguranca da sua conta exigindo um codigo do seu celular ao fazer login.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {step === 'enrolling' && (
          <div className="space-y-6">
            <div className="flex flex-col items-center space-y-4 text-center">
              <p className="text-sm font-medium">
                Escaneie o codigo QR no seu aplicativo de autenticacao:
              </p>
              {qrCode ? (
                <div className="p-4 bg-card rounded-xl border">
                  <img src={qrCode} alt="QR Code MFA" className="w-48 h-48" loading="lazy" />
                </div>
              ) : (
                <div className="w-48 h-48 bg-muted animate-pulse rounded-xl flex items-center justify-center">
                  <QrCode className="w-10 h-10 text-muted-foreground opacity-20" />
                </div>
              )}
            </div>

            <div className="space-y-2 max-w-xs mx-auto">
              <Label htmlFor="mfa-code">Codigo de verificacao</Label>
              <div className="flex gap-2">
                <Input
                  id="mfa-code"
                  placeholder="000000"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  maxLength={6}
                />
                <Button onClick={verifyMFA} disabled={loading || verifyCode.length < 6}>
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Verificar
                </Button>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setTabStep('list');
                  void carregarFatores();
                }}
                disabled={loading}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {step === 'verified' && (
          <div className="flex flex-col items-center py-6 space-y-4 text-center">
            <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-success" />
            </div>
            <div className="space-y-2">
              <p className="font-medium text-lg">Fator verificado!</p>
              <p className="text-sm text-muted-foreground max-w-xs">
                Sua conta agora esta protegida com autenticacao em duas etapas.
              </p>
            </div>
            <Button variant="outline" onClick={() => setTabStep('list')}>
              Voltar a lista de fatores
            </Button>
          </div>
        )}

        {step === 'list' && (
          <>
            {carregandoFatores ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : ativo ? (
              <ul className="space-y-2" aria-label="Fatores de verificacao ativos">
                {fatores.map((f) => (
                  <li
                    key={f.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-card p-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium truncate">
                        {f.friendlyName ?? 'Aplicativo de autenticacao'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Cadastrado em {dataCurta(f.createdAt)} · Ultimo uso:{' '}
                        {dataCurta(f.lastChallengedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">Verificado</Badge>
                      {confirmandoRemocao === f.id ? (
                        <>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => removerFator(f.id)}
                            disabled={loading}
                          >
                            Confirmar remocao
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmandoRemocao(null)}
                            disabled={loading}
                          >
                            Cancelar
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setConfirmandoRemocao(f.id)}
                          aria-label={`Remover ${f.friendlyName ?? 'fator'}`}
                        >
                          <Trash2 className="w-3 h-3 mr-1" /> Remover
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="flex flex-col items-center py-6 space-y-4 text-center">
                <Shield className="w-12 h-12 text-muted-foreground opacity-20" />
                <div className="space-y-2">
                  <p className="font-medium">O MFA nao esta ativado</p>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Utilize aplicativos como Google Authenticator ou Authy para gerar codigos.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-2 border-t border-border pt-4">
              <Label htmlFor="mfa-friendly-name">
                {ativo
                  ? 'Nome do novo aplicativo (segundo dispositivo)'
                  : 'Nome do aplicativo (opcional)'}
              </Label>
              <div className="flex flex-wrap gap-2">
                <Input
                  id="mfa-friendly-name"
                  placeholder="Ex.: Celular pessoal"
                  value={nomeNovo}
                  onChange={(e) => setNomeNovo(e.target.value)}
                  maxLength={60}
                  className="max-w-xs"
                />
                <Button onClick={enrollMFA} disabled={loading}>
                  {loading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <PlusCircle className="w-4 h-4 mr-2" />
                  )}
                  {ativo ? 'Adicionar outro dispositivo' : 'Ativar agora'}
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
