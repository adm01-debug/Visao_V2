/**
 * Som dos alertas — mudo, volume global e teste por severidade.
 *
 * Por que existe: `src/lib/alertSounds.ts` exporta `setAlertSoundsMuted`,
 * `setSoundVolume` e `updateSoundSettings`, e **nenhum arquivo de UI** os
 * chamava — só o arquivo de teste. Os 4 hooks que tocam alerta
 * (useRealtimeAlerts, usePlateDetections, useStreamFaceDetection,
 * useMultiCameraRecognition) usavam apenas as funcoes de reproducao. Resultado:
 * o alerta tocava e o usuario nao tinha como silenciar nem baixar o volume.
 *
 * Em produto de vigilancia com alerta critico, nao poder silenciar e um
 * problema de uso, nao de acabamento.
 *
 * A persistencia e a que o modulo ja tinha: localStorage. Nao mexe em tabela,
 * nao depende de segredo, e vale por navegador — igual ao mudo que ja existia.
 */
import { useCallback, useEffect, useState } from 'react';
import { Volume2, VolumeX, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { SettingsSection, SettingRow } from './SettingsSection';
import {
  getAlertSoundsMuted,
  setAlertSoundsMuted,
  getSoundVolume,
  setSoundVolume,
  playAlertSound,
  playCriticalAlertSound,
  type AlertSeverity,
} from '@/lib/alertSounds';

const SEVERIDADES: Array<{ valor: AlertSeverity; rotulo: string }> = [
  { valor: 'low', rotulo: 'Baixa' },
  { valor: 'medium', rotulo: 'Média' },
  { valor: 'high', rotulo: 'Alta' },
  { valor: 'critical', rotulo: 'Crítica' },
];

export function AlertSoundSettings() {
  const [mudo, setMudo] = useState(false);
  const [volume, setVolume] = useState(100);
  const [tocando, setTocando] = useState<AlertSeverity | null>(null);

  // Lê o estado persistido só no cliente: em SSR/teste o localStorage pode
  // nem existir, e o módulo já trata isso devolvendo o padrão.
  useEffect(() => {
    setMudo(getAlertSoundsMuted());
    setVolume(Math.round(getSoundVolume() * 100));
  }, []);

  const alternarMudo = useCallback((proximo: boolean) => {
    setMudo(proximo);
    setAlertSoundsMuted(proximo);
  }, []);

  const ajustarVolume = useCallback((valores: number[]) => {
    const pct = valores[0] ?? 0;
    setVolume(pct);
    setSoundVolume(pct / 100);
  }, []);

  const testar = useCallback(async (severidade: AlertSeverity) => {
    setTocando(severidade);
    try {
      // forcePlay: o teste tem de soar mesmo com o mudo ligado, senão o
      // usuário não consegue calibrar o volume antes de desligar o mudo.
      if (severidade === 'critical') await playCriticalAlertSound();
      else await playAlertSound(severidade, true);
    } finally {
      setTocando(null);
    }
  }, []);

  return (
    <SettingsSection
      title="Som dos alertas"
      description="Vale neste navegador"
      icon={mudo ? VolumeX : Volume2}
    >
      <SettingRow label="Silenciar" description="Nenhum alerta emite som">
        <Switch
          checked={mudo}
          onCheckedChange={alternarMudo}
          aria-label="Silenciar som dos alertas"
        />
      </SettingRow>

      <SettingRow
        label={`Volume geral — ${volume}%`}
        description="Multiplica o volume de cada severidade"
      >
        <div className="w-40">
          <Slider
            value={[volume]}
            onValueChange={ajustarVolume}
            min={0}
            max={100}
            step={5}
            disabled={mudo}
            aria-label="Volume geral dos alertas"
          />
        </div>
      </SettingRow>

      <SettingRow label="Testar" description="Toca o som de cada severidade">
        <div className="flex flex-wrap gap-2">
          {SEVERIDADES.map(({ valor, rotulo }) => (
            <Button
              key={valor}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => testar(valor)}
              disabled={tocando !== null}
              aria-label={`Testar som de severidade ${rotulo}`}
            >
              <Play className="h-3 w-3 mr-1" aria-hidden="true" />
              {rotulo}
            </Button>
          ))}
        </div>
      </SettingRow>
    </SettingsSection>
  );
}
