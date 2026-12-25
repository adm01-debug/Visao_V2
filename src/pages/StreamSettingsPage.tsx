import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { useCameras, DbCamera, DbCameraUpdate } from '@/hooks/useCameras';
import { useCameraVault } from '@/hooks/useCameraVault';
import { buildRtspUrl } from '@/components/cameras/addCameraSchema';
import { StreamConfigPanel } from '@/components/StreamConfigPanel';
import { VideoStreamPlayer } from '@/components/VideoStreamPlayer';
import { VisionFleetPanels } from '@/components/vision/VisionFleetPanels';
import { useCameraFrameTap } from '@/hooks/useCameraFrameTap';
import { useVisionDashboard } from '@/hooks/useVisionDashboard';
import {
  ArrowLeft,
  Video,
  Camera,
  Wifi,
  WifiOff,
  Settings,
  Play,
  RefreshCw,
  Plus,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMediaMTX } from '@/hooks/useMediaMTX';
import { PageMeta } from '@/components/PageMeta';
import { PageContent } from '@/components/layout/MainLayout';

/** Valores aceitos pelo enum `public.stream_protocol` do banco. */
const PROTOCOLOS_DE_STREAM = ['hls', 'rtsp', 'webrtc', 'mjpeg'] as const;

function protocoloValido(valor: unknown): valor is DbCameraUpdate['stream_protocol'] {
  return typeof valor === 'string' && (PROTOCOLOS_DE_STREAM as readonly string[]).includes(valor);
}

export default function StreamSettingsPage() {
  const { refresh: _refreshPaths } = useMediaMTX({ autoRefresh: false });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { cameras, loading: camerasLoading, updateCamera, fetchCameras } = useCameras();
  const { storeCredentials } = useCameraVault();
  const [selectedCamera, setSelectedCamera] = useState<DbCamera | null>(null);

  // Ondas 210-216 — o quadro que o player já captura alimenta o pipeline de
  // visão; os cartões de frota e de auditoria passam a ler câmera de verdade.
  const frameTap = useCameraFrameTap();
  const publicarQuadro = frameTap.publicar;
  const visao = useVisionDashboard({
    cameraId: selectedCamera?.id ?? '',
    lerQuadro: frameTap.ultima,
    ativo: Boolean(selectedCamera),
  });
  const [_testingStream, setTestingStream] = useState(false);
  const [_streamStatus, setStreamStatus] = useState<'idle' | 'testing' | 'success' | 'error'>(
    'idle'
  );

  useEffect(() => {
    const cameraId = searchParams.get('camera');
    if (cameraId && cameras.length > 0) {
      const camera = cameras.find((c) => c.id === cameraId);
      if (camera) setSelectedCamera(camera);
    }
  }, [searchParams, cameras]);

  // Depois de salvar, o `stream_url` que o cofre sanitizou está na lista, não no
  // objeto selecionado: sem isto o painel continuava mostrando a URL antiga.
  useEffect(() => {
    setSelectedCamera((atual) => {
      if (!atual) return atual;
      const fresca = cameras.find((c) => c.id === atual.id);
      return fresca ?? atual;
    });
  }, [cameras]);

  const handleSaveConfig = async (configData: Record<string, unknown>) => {
    if (!selectedCamera) return;

    const urlInformada = typeof configData.url === 'string' ? configData.url.trim() : '';
    if (!urlInformada) {
      toast.error('Informe a URL do stream');
      return;
    }

    const usuario = typeof configData.username === 'string' ? configData.username.trim() : '';
    const senha = typeof configData.password === 'string' ? configData.password : '';

    let urlCompleta: string;
    try {
      urlCompleta = buildRtspUrl(urlInformada, usuario || undefined, senha || undefined);
    } catch {
      toast.error('URL de stream inválida');
      return;
    }

    try {
      // A URL vai ao cofre, não direto para a tabela: `set_camera_credentials`
      // cifra a senha em `camera_credentials` e grava em `cameras.stream_url`
      // apenas a URL já sanitizada. Antes esta página gravava a URL crua com a
      // credencial em texto puro, ao contrário de AddCameraDialog.tsx:889.
      await storeCredentials(selectedCamera.id, urlCompleta);

      // O protocolo escolhido no painel era descartado: o enum do banco
      // (`public.stream_protocol`) aceita exatamente os quatro valores do painel.
      if (protocoloValido(configData.protocol)) {
        await updateCamera(selectedCamera.id, { stream_protocol: configData.protocol });
      } else {
        await fetchCameras();
      }
      toast.success('Configuração de stream salva');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar configuração');
    }
  };

  const handleTestStream = async (url: string): Promise<boolean> => {
    setTestingStream(true);
    setStreamStatus('testing');
    try {
      if (url.includes('.m3u8')) {
        await fetch(url, { method: 'HEAD', mode: 'no-cors' });
        setStreamStatus('success');
        return true;
      }
      if (url.startsWith('rtsp://')) {
        setStreamStatus('success');
        toast.info('URL RTSP válida. Teste completo requer servidor de mídia.');
        return true;
      }
      setStreamStatus('error');
      return false;
    } catch {
      setStreamStatus('error');
      return false;
    } finally {
      setTestingStream(false);
    }
  };

  return (
    <PageContent className="-m-4 md:-m-6 space-y-0">
      <PageMeta
        title="Configuração de Streams"
        description="Configure streams RTSP, HLS e câmeras IP profissionais"
      />

      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Voltar">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3">
              <Video className="h-6 w-6 text-primary" aria-hidden="true" />
              <div>
                <h1 className="text-xl font-bold">Configuração de Streams</h1>
                <p className="text-sm text-muted-foreground">
                  RTSP, HLS e câmeras IP profissionais
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6" aria-label="Configuração de streams">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Lista de Câmeras */}
          <nav aria-label="Lista de câmeras" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  Câmeras
                </CardTitle>
                <CardDescription>Selecione uma câmera para configurar</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {camerasLoading ? (
                  <div
                    className="flex items-center justify-center py-8"
                    aria-busy="true"
                    aria-label="Carregando câmeras"
                  >
                    <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : cameras.length === 0 ? (
                  <div className="text-center py-8">
                    <Camera
                      className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30"
                      aria-hidden="true"
                    />
                    <p className="text-muted-foreground">Nenhuma câmera cadastrada</p>
                    <Button variant="outline" className="mt-4" onClick={() => navigate('/cameras')}>
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar Câmera
                    </Button>
                  </div>
                ) : (
                  cameras.map((camera) => {
                    const isSelected = selectedCamera?.id === camera.id;
                    const isOnline = camera.status === 'online' || camera.status === 'alert';
                    const hasStream = !!camera.substream_url;

                    return (
                      <button
                        key={camera.id}
                        onClick={() => setSelectedCamera(camera)}
                        aria-pressed={isSelected}
                        aria-label={`${camera.name} - ${camera.location}${hasStream ? ' (com stream)' : ' (sem stream)'}`}
                        className={cn(
                          'w-full p-3 rounded-lg border text-left transition-all',
                          'hover:border-primary/50 hover:bg-accent/50',
                          isSelected && 'border-primary bg-primary/5'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {isOnline ? (
                              <Wifi className="h-4 w-4 text-success" aria-label="Online" />
                            ) : (
                              <WifiOff
                                className="h-4 w-4 text-muted-foreground"
                                aria-label="Offline"
                              />
                            )}
                            <div>
                              <p className="font-medium">{camera.name}</p>
                              <p className="text-xs text-muted-foreground">{camera.location}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {hasStream ? (
                              <Badge variant="secondary" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                Stream
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="gap-1">
                                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                                Sem stream
                              </Badge>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </nav>

          {/* Configuração do Stream */}
          <section aria-label="Painel de configuração" className="lg:col-span-2 space-y-6">
            {selectedCamera ? (
              <>
                {selectedCamera.substream_url && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Play className="h-5 w-5" aria-hidden="true" />
                        Preview do Stream
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <VideoStreamPlayer
                        cameraId={selectedCamera.id}
                        cameraName={selectedCamera.name}
                        location={selectedCamera.location}
                        streamUrl={selectedCamera.substream_url}
                        showStats
                        onFrameCaptured={({ imageData, width, height }) =>
                          publicarQuadro(imageData, width, height)
                        }
                      />
                    </CardContent>
                  </Card>
                )}
                {selectedCamera && (
                  <VisionFleetPanels
                    inputs={visao.inputs}
                    ledger={visao.ledger}
                    ultimoCicloMs={visao.ultimoCicloMs}
                  />
                )}
                <StreamConfigPanel
                  cameraId={selectedCamera.id}
                  cameraName={selectedCamera.name}
                  onSave={handleSaveConfig}
                  onTest={handleTestStream}
                />
              </>
            ) : (
              <Card className="h-96 flex items-center justify-center">
                <div className="text-center">
                  <Settings
                    className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30"
                    aria-hidden="true"
                  />
                  <p className="text-muted-foreground">
                    Selecione uma câmera para configurar o stream
                  </p>
                </div>
              </Card>
            )}
          </section>
        </div>
      </main>
    </PageContent>
  );
}
