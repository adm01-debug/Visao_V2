/**
 * N-215 — Banner de instalação do PWA.
 *
 * Recuperado de `5545a8312e` (perdido em `c171dbb33`). Reaproveitamos o desenho
 * e o comportamento, agora com acessibilidade mínima (rótulos nomeados, botão
 * de fechar anunciado), estado de progresso e dispensa persistida por sessão —
 * um banner que reaparece a cada scroll é a primeira coisa que o usuário
 * aprende a ignorar.
 */

import { useEffect, useState } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { cn } from '@/lib/utils';

const DISPENSA_CHAVE = 'visao.install-banner.dismissed';

function jaFoiDispensado(): boolean {
  try {
    return window.sessionStorage.getItem(DISPENSA_CHAVE) === '1';
  } catch {
    return false;
  }
}

export interface InstallBannerProps {
  readonly className?: string;
  /** Chamado logo após uma instalação aceita. */
  readonly onInstalled?: () => void;
}

export function InstallBanner({ className, onInstalled }: InstallBannerProps) {
  const { isInstallable, install } = useInstallPrompt();
  const [dispensado, setDispensado] = useState(jaFoiDispensado);
  const [instalando, setInstalando] = useState(false);

  /* O evento só chega depois da montagem: dispensar vale para o resto da sessão. */
  useEffect(() => {
    if (!dispensado) return;
    try {
      window.sessionStorage.setItem(DISPENSA_CHAVE, '1');
    } catch {
      /* armazenamento bloqueado: o banner volta na próxima carga, nada quebra */
    }
  }, [dispensado]);

  if (!isInstallable || dispensado) return null;

  const instalar = async () => {
    setInstalando(true);
    try {
      const aceito = await install();
      if (aceito) onInstalled?.();
    } finally {
      setInstalando(false);
    }
  };

  return (
    <div
      role="region"
      aria-label="Instalar aplicativo"
      className={cn(
        'fixed bottom-4 left-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-primary/30 bg-card p-4 shadow-lg md:left-auto md:right-4 md:w-96',
        className
      )}
    >
      <Download className="h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Instalar o VISÃO</p>
        <p className="text-xs text-muted-foreground">
          Acesse mais rápido e receba notificações de alerta.
        </p>
      </div>
      <Button size="sm" onClick={() => void instalar()} disabled={instalando}>
        {instalando ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        Instalar
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        aria-label="Dispensar convite de instalação"
        onClick={() => setDispensado(true)}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
