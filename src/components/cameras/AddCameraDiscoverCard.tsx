/**
 * VISÃO — E186: bloco de descoberta ONVIF do cadastro de câmera.
 *
 * Extraído de `AddCameraDialog` (73 KB) sem alteração de comportamento: é o
 * mesmo JSX, com o estado (`autoDiscover`, `relayAgents`) e as ações
 * (`handleAutoDiscover`, abrir o assistente de conectividade) chegando por
 * props em vez de nascerem dentro do diálogo.
 */
import { Search, AlertTriangle, Sparkles, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { RelayAgentSelector } from '@/components/ptz/RelayAgentSelector';
import { RelayHealthWatchdog } from '@/components/ptz/RelayHealthWatchdog';
import type { AutoDiscoverState, RelayAgentOption } from './AddCameraDialog';

export interface AddCameraDiscoverCardProps {
  autoDiscover: AutoDiscoverState;
  setAutoDiscover: (updater: (state: AutoDiscoverState) => AutoDiscoverState) => void;
  relayAgents: RelayAgentOption[];
  onDiscover: () => void;
  onOpenConnectivityWizard: () => void;
}

        <div className="space-y-2 rounded-md border border-dashed border-primary/40 bg-primary/5 p-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Search className="h-4 w-4 text-primary" aria-hidden />
            Descoberta automática ONVIF
          </div>
          <p className="text-xs text-muted-foreground">
            Informe apenas o IP/hostname da câmera + usuário/senha (acima) e nós preenchemos
            porta, RTSP principal, substream e PTZ automaticamente.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              aria-label="IP ou hostname da câmera"
              placeholder="192.168.1.10 ou cam.exemplo.com"
              autoComplete="off"
              spellCheck={false}
              value={autoDiscover.host}
              onChange={(e) => setAutoDiscover((s) => ({ ...s, host: e.target.value }))}
              disabled={autoDiscover.loading}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={handleAutoDiscover}
              disabled={autoDiscover.loading}
              className="sm:w-52"
            >
              {autoDiscover.loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Search className="mr-2 h-4 w-4" />
              )}
              {autoDiscover.manualMode ? 'Conectar ao endpoint' : 'Descobrir agora'}
            </Button>
          </div>
          <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              checked={autoDiscover.manualMode}
              onChange={(e) => setAutoDiscover((s) => ({ ...s, manualMode: e.target.checked }))}
              className="h-3 w-3"
            />
            Configuração manual do endpoint ONVIF (pular varredura e usar porta específica)
          </label>
          {autoDiscover.manualMode && (
            <div className="flex flex-col gap-2 rounded-md border border-border/60 bg-background/60 p-2 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1">
                <Label htmlFor="add-cam-onvif-port" className="text-[11px]">
                  Porta ONVIF (ex.: 80, 8000, 2020)
                </Label>
                <Input
                  id="add-cam-onvif-port"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="8000"
                  value={autoDiscover.manualPort}
                  onChange={(e) =>
                    setAutoDiscover((s) => ({
                      ...s,
                      manualPort: e.target.value.replace(/\D/g, '').slice(0, 5),
                    }))
                  }
                  disabled={autoDiscover.loading}
                />
              </div>
              <p className="text-[11px] text-muted-foreground sm:max-w-[55%]">
                Use quando a câmera responde ONVIF em uma porta customizada ou quando a varredura
                automática não encontrou endpoint. A opção "hosts privados/LAN" é habilitada
                automaticamente nesse modo.
              </p>
            </div>
          )}
          <div className="flex flex-col gap-2 rounded-md border border-border/60 bg-background/60 p-2">
            <Label className="text-[11px]">Rotear via Agente Local (relé)</Label>
            <RelayAgentSelector
              value={autoDiscover.relayAgentId || null}
              onChange={(id) => setAutoDiscover((s) => ({ ...s, relayAgentId: id ?? '' }))}
              compact
            />
            <RelayHealthWatchdog
              agentId={autoDiscover.relayAgentId || null}
              onFallbackDirect={() => setAutoDiscover((s) => ({ ...s, relayAgentId: '' }))}
            />
            <p className="text-[11px] text-muted-foreground">
              Use o relé quando a câmera está em rede privada sem port-forward ou VPN. O agente
              executa a chamada localmente e devolve a resposta.
            </p>
          </div>
          {!autoDiscover.manualMode && (
            <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <input
                type="checkbox"
                checked={autoDiscover.allowPrivate}
                onChange={(e) =>
                  setAutoDiscover((s) => ({ ...s, allowPrivate: e.target.checked }))
                }
                className="h-3 w-3"
              />
              Permitir hosts privados/LAN (só funciona se houver rota interna até a câmera)
            </label>
          )}
          {autoDiscover.ok === true && (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default" className="gap-1">
                <ShieldCheck className="h-3 w-3" /> {autoDiscover.message}
              </Badge>
              {autoDiscover.profileDisplayName && (
                <Badge
                  variant="outline"
                  className="gap-1 border-primary/40 text-primary"
                  title={`Perfil ONVIF/OEM detectado (${autoDiscover.profileId})`}
                >
                  <Sparkles className="h-3 w-3" /> Perfil {autoDiscover.profileDisplayName}
                </Badge>
              )}
            </div>
          )}
          {autoDiscover.ok === false && (
            <Badge variant="destructive" className="max-w-full whitespace-normal">
              {autoDiscover.message}
            </Badge>
          )}
          {autoDiscover.ok === false && autoDiscover.errorDetail && (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs">
              <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-destructive">
                <AlertTriangle className="h-4 w-4" />
                {autoDiscover.errorDetail.title}
              </div>
              <p className="mb-2 text-muted-foreground">{autoDiscover.errorDetail.hint}</p>
              {autoDiscover.errorDetail.testedPorts.length > 0 && (
                <p className="mb-2 font-mono text-[11px] text-muted-foreground">
                  Portas testadas: {autoDiscover.errorDetail.testedPorts.join(', ')}
                </p>
              )}
              <div className="mb-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Como resolver
              </div>
              <ol className="ml-4 list-decimal space-y-1.5 text-foreground">
                {autoDiscover.errorDetail.steps.map((step, i) => (
                  <li key={i} className="leading-snug">
                    {step}
                  </li>
                ))}
              </ol>
              <div className="mt-3 flex flex-wrap gap-2">
                {autoDiscover.errorDetail.code === 'private_host_blocked' && (
                  <Button type="button" size="sm" onClick={() => setConnectivityWizardOpen(true)}>
                    Abrir assistente de conectividade
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setAutoDiscover((s) => ({ ...s, manualMode: true }))}
                  disabled={autoDiscover.manualMode}
                >
                  Ativar configuração manual
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleProbePorts}
                  disabled={portProbe.loading}
                >
                  Testar portas agora
                </Button>
                {relayAgents.length === 0 ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => window.open('/agentes-locais', '_blank', 'noopener')}
                  >
                    Instalar agente local
                  </Button>
                ) : (
                  !autoDiscover.relayAgentId && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setAutoDiscover((s) => ({ ...s, relayAgentId: relayAgents[0]?.id ?? '' }))
                      }
                    >
                      Usar agente local
                    </Button>
                  )
                )}
              </div>
            </div>
          )}

          <div className="mt-2 space-y-2 rounded-md border border-border/40 bg-background/60 p-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-medium">Diagnóstico de portas (pré-teste)</div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleProbePorts}
                disabled={portProbe.loading || !autoDiscover.host.trim()}
              >
                {portProbe.loading ? (
                  <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                ) : (
                  <Search className="mr-2 h-3 w-3" />
                )}
                Testar portas
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Verifica quais portas ONVIF/RTSP/HTTP respondem no host informado, a partir do mesmo
              ambiente que rodará o autodiscover. Útil para diagnosticar firewall e escolher a
              porta correta antes de tentar descobrir.
            </p>
            {portProbe.error && (
              <Badge variant="destructive" className="max-w-full whitespace-normal">
                {portProbe.error}
              </Badge>
            )}
            {portProbe.results.length > 0 && (
              <div className="space-y-1">
                <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                  {portProbe.results.map((r) => (
                    <div
                      key={r.port}
                      className={`flex items-center justify-between rounded border px-2 py-1 text-[11px] ${
                        r.reachable
                          ? 'border-success/40 bg-success/5 text-success'
                          : 'border-border/60 bg-muted/30 text-muted-foreground'
                      }`}
                      title={r.reason ? `motivo: ${r.reason}` : ''}
                    >
                      <span className="font-mono">:{r.port}</span>
                      <span>
                        {r.reachable
                          ? r.http_status
                            ? `HTTP ${r.http_status}`
                            : `${r.latency_ms}ms`
                          : (r.reason ?? 'fechado')}
                      </span>
                    </div>
                  ))}
                </div>
                {portProbe.summary && portProbe.summary.suggested_onvif.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 text-[11px]">
                    <span className="text-muted-foreground">Candidatos ONVIF:</span>
                    {portProbe.summary.suggested_onvif.map((p) => (
                      <Badge
                        key={p}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() =>
                          setAutoDiscover((s) => ({
                            ...s,
                            manualMode: true,
                            manualPort: String(p),
                          }))
                        }
                      >
                        usar :{p}
                      </Badge>
                    ))}
                  </div>
                )}
                {portProbe.nextStep && (
                  <p className="text-[11px] text-muted-foreground">{portProbe.nextStep}</p>
                )}
              </div>
            )}
          </div>
        </div>
