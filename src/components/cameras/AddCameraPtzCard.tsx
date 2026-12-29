/**
 * VISÃO — E186: bloco de controle PTZ do cadastro de câmera.
 *
 * Extraído de `AddCameraDialog` sem alteração de comportamento. O formulário
 * chega por prop (`form`) porque o cadastro inteiro é um `react-hook-form` só —
 * o PTZ escreve em `ptzConfig.*`.
 */
import type { UseFormReturn } from 'react-hook-form';
import { Eye, EyeOff, Gamepad2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PTZ_PROTOCOLS } from './AddCameraDialog';
import type { PtzProtocol } from './AddCameraDialog';

export interface AddCameraPtzCardProps {
  form: UseFormReturn<any>;
  ptzProtocol: PtzProtocol;
  ptzSpeed: number;
  showPtzPass: boolean;
  onTogglePtzPass: () => void;
}

        {true && (
          <div className="space-y-3 rounded-md border border-primary/30 bg-primary/5 p-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Gamepad2 className="h-4 w-4 text-primary" />
              Controle PTZ
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ptz-protocol">Protocolo</Label>
                <Select
                  value={ptzProtocol}
                  onValueChange={(v) => form.setValue('ptzConfig.protocol', v as PtzProtocol)}
                >
                  <SelectTrigger id="ptz-protocol">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PTZ_PROTOCOLS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ptz-endpoint">Endpoint (IP/host) *</Label>
                <Input
                  id="ptz-endpoint"
                  autoComplete="off"
                  placeholder="192.168.1.10"
                  aria-invalid={!!form.formState.errors.ptzConfig?.endpoint}
                  {...form.register('ptzConfig.endpoint')}
                />
                {form.formState.errors.ptzConfig?.endpoint && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.ptzConfig.endpoint.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ptz-port">Porta</Label>
                <Input
                  id="ptz-port"
                  type="number"
                  min={1}
                  max={65535}
                  {...form.register('ptzConfig.port', { valueAsNumber: true })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ptz-channel">Canal</Label>
                <Input
                  id="ptz-channel"
                  type="number"
                  min={1}
                  max={64}
                  {...form.register('ptzConfig.channel', { valueAsNumber: true })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ptz-user">Usuário PTZ *</Label>
                <Input
                  id="ptz-user"
                  autoComplete="off"
                  aria-invalid={!!form.formState.errors.ptzConfig?.username}
                  {...form.register('ptzConfig.username')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ptz-pass">Senha PTZ *</Label>
                <div className="relative">
                  <Input
                    id="ptz-pass"
                    type={showPtzPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    aria-invalid={!!form.formState.errors.ptzConfig?.password}
                    {...form.register('ptzConfig.password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPtzPass((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPtzPass ? 'Ocultar senha' : 'Mostrar senha'}
                    tabIndex={-1}
                  >
                    {showPtzPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="ptz-speed">Velocidade padrão</Label>
                <span className="text-xs text-muted-foreground">
                  {Math.round(ptzSpeed * 100)}%
                </span>
              </div>
              <Slider
                id="ptz-speed"
                min={0.1}
                max={1}
                step={0.05}
                value={[ptzSpeed]}
                onValueChange={([v]) => form.setValue('ptzConfig.default_speed', v)}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleDiscoverPtz}
                disabled={discover.loading}
              >
                {discover.loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                Testar &amp; descobrir
              </Button>
              {discover.ok === true && (
                <Badge variant="default" className="gap-1">
                  <ShieldCheck className="h-3 w-3" /> {discover.message}
                </Badge>
              )}
              {discover.ok === false && (
                <Badge
                  variant="destructive"
                  className="max-w-[280px] truncate"
                  title={discover.message ?? undefined}
                >
                  {discover.message}
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              A descoberta consulta capabilities e importa presets existentes via SOAP ONVIF
              (WS-UsernameToken).
            </p>
          </div>
        )}
