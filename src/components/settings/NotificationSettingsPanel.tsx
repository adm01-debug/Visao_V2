/**
 * Painel de configurações de notificações push
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useWebPush } from '@/hooks/useWebPush';
import { Separator } from '@/components/ui/separator';
import {
  Bell,
  BellOff,
  Volume2,
  VolumeX,
  TestTube,
  Smartphone,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useRealtimeAlertNotifications } from '@/hooks/useRealtimeAlertNotifications';
import { isNotificationSupported } from '@/lib/browserNotifications';
import { toast } from 'sonner';

export function NotificationSettingsPanel() {
  const {
    pushPermission,
    isPushEnabled,
    togglePush,
    toggleSound,
    isSoundEnabled,
    requestPushPermission,
    sendTestPush,
    sendTestSound,
  } = useRealtimeAlertNotifications();

  const [soundEnabled, setSoundEnabled] = useState(isSoundEnabled());
  const isSupported = isNotificationSupported();

  // N-051: push de verdade (servidor → navegador), inclusive com a aba fechada.
  // O "push" acima só dispara `new Notification` com a aba aberta.
  const webPush = useWebPush();
  const podeAssinar = webPush.estado !== 'indisponivel' && webPush.estado !== 'nao_configurado';

  const handleWebPushToggle = async (enabled: boolean) => {
    if (enabled) {
      const ok = await webPush.ativar();
      if (ok) toast.success('Você vai receber os alertas mesmo com o sistema fechado.');
      else if (webPush.erro) toast.error(webPush.erro);
      return;
    }
    await webPush.desativar();
    toast.success('Notificações fora do navegador desativadas.');
  };

  const handleSoundToggle = (enabled: boolean) => {
    setSoundEnabled(enabled);
    toggleSound(enabled);
    toast.success(enabled ? 'Som de alertas ativado' : 'Som de alertas desativado');
  };

  const handlePushToggle = async (enabled: boolean) => {
    if (enabled && pushPermission !== 'granted') {
      const permission = await requestPushPermission();
      if (permission !== 'granted') {
        toast.error('Permissão negada. Habilite nas configurações do navegador.');
        return;
      }
    }
    togglePush(enabled);
    toast.success(enabled ? 'Notificações push ativadas' : 'Notificações push desativadas');
  };

  const handleRequestPermission = async () => {
    const permission = await requestPushPermission();
    if (permission === 'granted') {
      toast.success('Permissão concedida! Notificações push ativadas.');
    } else if (permission === 'denied') {
      toast.error('Permissão negada. Verifique as configurações do seu navegador.');
    }
  };

  const getPermissionBadge = () => {
    switch (pushPermission) {
      case 'granted':
        return (
          <Badge variant="default" className="bg-success/20 text-success border-success/30">
            Permitido
          </Badge>
        );
      case 'denied':
        return <Badge variant="destructive">Bloqueado</Badge>;
      default:
        return <Badge variant="secondary">Não solicitado</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notificações em Tempo Real
        </CardTitle>
        <CardDescription>Configure como você deseja receber alertas do sistema</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Push Notifications Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                Notificações Push
              </Label>
              <p className="text-sm text-muted-foreground">
                Receba alertas mesmo quando o navegador estiver em segundo plano
              </p>
            </div>
            <div className="flex items-center gap-2">
              {getPermissionBadge()}
              <Switch
                checked={isPushEnabled && pushPermission === 'granted'}
                onCheckedChange={handlePushToggle}
                disabled={!isSupported || pushPermission === 'denied'}
              />
            </div>
          </div>

          {!isSupported && (
            <div className="flex items-center gap-2 p-3 bg-warning/10 border border-warning/20 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-warning" />
              <span className="text-sm text-warning">
                Seu navegador não suporta notificações push
              </span>
            </div>
          )}

          {pushPermission === 'denied' && isSupported && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <BellOff className="h-4 w-4 text-destructive" />
              <span className="text-sm text-destructive">
                Notificações bloqueadas. Altere nas configurações do navegador.
              </span>
            </div>
          )}

          {pushPermission === 'default' && isSupported && (
            <Button variant="outline" onClick={handleRequestPermission} className="w-full">
              <Bell className="h-4 w-4 mr-2" />
              Solicitar Permissão de Notificações
            </Button>
          )}
        </div>

        {webPush.estado === 'nao_configurado' && (
          <div className="flex items-center gap-2 p-3 bg-muted border border-border rounded-lg">
            <BellOff className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Notificações fora do navegador ainda não foram configuradas no servidor.
            </span>
          </div>
        )}

        {webPush.estado === 'negado' && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
            <BellOff className="h-4 w-4 text-destructive" />
            <span className="text-sm text-destructive">
              Notificações fora do navegador bloqueadas. Libere as notificações deste site no
              navegador para receber alertas com o sistema fechado.
            </span>
          </div>
        )}

        {webPush.erro && (
          <div className="flex items-center gap-2 p-3 bg-warning/10 border border-warning/20 rounded-lg">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <span className="text-sm text-warning">{webPush.erro}</span>
          </div>
        )}

        <Separator />

        {/* Sound Alerts Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base flex items-center gap-2">
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                Sons de Alerta
              </Label>
              <p className="text-sm text-muted-foreground">
                Reproduz som quando alertas críticos ou altos chegam
              </p>
            </div>
            <Switch checked={soundEnabled} onCheckedChange={handleSoundToggle} />
          </div>
        </div>

        <Separator />

        {/* Severity Info */}
        <div className="space-y-3">
          <Label className="text-base">Níveis de Severidade</Label>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center gap-2 p-2 bg-destructive/10 rounded-lg">
              <span className="text-destructive">🚨</span>
              <span className="text-muted-foreground">Crítico - Push + Som forte</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-warning/10 rounded-lg">
              <span className="text-warning">⚠️</span>
              <span className="text-muted-foreground">Alto - Push + Som</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-warning/8 rounded-lg">
              <span className="text-warning/80">📢</span>
              <span className="text-muted-foreground">Médio - Apenas toast</span>
            </div>
            <div className="flex items-center gap-2 p-2 bg-primary/10 rounded-lg">
              <span className="text-primary">ℹ️</span>
              <span className="text-muted-foreground">Baixo - Apenas toast</span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Alertas fora do navegador (Web Push) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-base flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                Alertas mesmo com o sistema fechado
              </Label>
              <p className="text-sm text-muted-foreground">
                Recebe o alerta no celular ou no computador sem precisar deixar esta aba aberta
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={webPush.inscrito ? 'default' : 'secondary'}>
                {webPush.inscrito ? 'Ativo neste dispositivo' : 'Inativo neste dispositivo'}
              </Badge>
              <Switch
                checked={webPush.inscrito}
                onCheckedChange={handleWebPushToggle}
                disabled={!podeAssinar || webPush.ocupado}
                aria-label="Alertas mesmo com o sistema fechado"
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Test Section */}
        <div className="space-y-3">
          <Label className="text-base flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Testar Notificações
          </Label>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={sendTestPush}
              disabled={pushPermission !== 'granted' || !isPushEnabled}
              className="flex-1"
            >
              <Bell className="h-4 w-4 mr-2" />
              Testar Push
            </Button>
            <Button
              variant="outline"
              onClick={sendTestSound}
              disabled={!soundEnabled}
              className="flex-1"
            >
              <Volume2 className="h-4 w-4 mr-2" />
              Testar Som
            </Button>
          </div>
        </div>

        {/* Info */}
        <div className="flex items-start gap-2 p-3 bg-muted/50 rounded-lg">
          <Info className="h-4 w-4 text-muted-foreground mt-0.5" />
          <p className="text-xs text-muted-foreground">
            As notificações push funcionam em tempo real através do Supabase Realtime. Alertas
            críticos requerem interação para serem descartados.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default NotificationSettingsPanel;
