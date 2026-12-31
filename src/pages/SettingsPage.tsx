/**
 * VISÃO - Sistema de Vigilância Inteligente
 * Página: Configurações (Refatorada)
 */

import { useState } from 'react';
import { Settings, Bell, Brain, ScanFace, Server, RefreshCw, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import { useSettingsData } from '@/components/settings/useSettingsData';
import { GeneralSettingsTab } from '@/components/settings/GeneralSettingsTab';
import { NotificationSettingsTab } from '@/components/settings/NotificationSettingsTab';
import { AnalysisSettingsTab } from '@/components/settings/AnalysisSettingsTab';
import { FaceSettingsTab } from '@/components/settings/FaceSettingsTab';
import { SystemSettingsTab } from '@/components/settings/SystemSettingsTab';
import { ArquivadosCard } from '@/components/settings/ArquivadosCard';
import { SettingsBackupCard } from '@/components/settings/SettingsBackupCard';
import { PageMeta } from '@/components/PageMeta';
import { PageContent } from '@/components/layout/MainLayout';

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState('general');
  const [motivo, setMotivo] = useState('');
  const s = useSettingsData();

  const fecharArquivar = () => {
    if (s.clearing) return;
    s.setConfirmClearData(null);
    setMotivo('');
  };
  const arquivar = async () => {
    if (!s.confirmClearData) return;
    await s.handleClearData(s.confirmClearData, motivo.trim());
    setMotivo('');
  };

  if (s.loading) {
    return (
      <PageContent>
        <PageMeta
          title="Configurações"
          description="Configure preferências e parâmetros do sistema"
        />
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </PageContent>
    );
  }

  return (
    <PageContent>
      <PageMeta
        title="Configurações"
        description="Configure preferências e parâmetros do sistema"
      />
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title flex items-center gap-2">
            <Settings className="w-6 h-6 text-primary" />
            Configurações
          </h1>
          <p className="text-sm text-muted-foreground">Gerencie as configurações do sistema</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={s.loadSettings}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Recarregar
          </Button>
          <Button onClick={s.saveSettings} disabled={s.saving}>
            <Save className="w-4 h-4 mr-2" />
            {s.saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="general">
            <Settings className="w-4 h-4 mr-2" />
            Geral
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="w-4 h-4 mr-2" />
            Notificações
          </TabsTrigger>
          <TabsTrigger value="analysis">
            <Brain className="w-4 h-4 mr-2" />
            Análise IA
          </TabsTrigger>
          <TabsTrigger value="face">
            <ScanFace className="w-4 h-4 mr-2" />
            Facial
          </TabsTrigger>
          <TabsTrigger value="system">
            <Server className="w-4 h-4 mr-2" />
            Sistema
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <GeneralSettingsTab settings={s.generalSettings} onChange={s.setGeneralSettings} />
        </TabsContent>
        <TabsContent value="notifications">
          <NotificationSettingsTab
            settings={s.notificationSettings}
            onChange={s.setNotificationSettings}
            newEmail={s.newEmail}
            setNewEmail={s.setNewEmail}
            newPhone={s.newPhone}
            setNewPhone={s.setNewPhone}
            addEmail={s.addEmail}
            removeEmail={s.removeEmail}
            addPhone={s.addPhone}
            removePhone={s.removePhone}
          />
        </TabsContent>
        <TabsContent value="analysis">
          <AnalysisSettingsTab settings={s.analysisSettings} onChange={s.setAnalysisSettings} />
        </TabsContent>
        <TabsContent value="face">
          <FaceSettingsTab settings={s.faceSettings} onChange={s.setFaceSettings} />
        </TabsContent>
        <TabsContent value="system">
          <div className="space-y-4">
            <SystemSettingsTab
              stats={s.systemStats}
              onClearData={(type) => s.setConfirmClearData(type)}
              generalSettings={s.generalSettings}
              notificationSettings={s.notificationSettings}
              analysisSettings={s.analysisSettings}
              faceSettings={s.faceSettings}
            />
            <ArquivadosCard />
            <SettingsBackupCard />
          </div>
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!s.confirmClearData} onOpenChange={() => fecharArquivar()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Arquivar os registros?</AlertDialogTitle>
            <AlertDialogDescription>
              Eles saem das listas, do painel e dos relatórios, que passam a dizer quantos foram
              arquivados. Nada é apagado: um administrador consegue desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="motivo-arquivar">Por que arquivar?</Label>
            <Input
              id="motivo-arquivar"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={300}
              placeholder="Ex.: fim dos testes da doca"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button
              onClick={() => void arquivar()}
              disabled={motivo.trim().length < 3 || s.clearing}
            >
              {s.clearing ? 'Arquivando...' : 'Arquivar'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContent>
  );
}

export default SettingsPage;
