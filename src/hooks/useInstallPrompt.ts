/**
 * N-215 — Instalação do PWA (`beforeinstallprompt`).
 *
 * Recuperado do trabalho de `249d8c35c4`/`5545a8312e`, que perdeu o arquivo na
 * limpeza de `c171dbb33`. O evento nunca reabre: o navegador invalida o objeto
 * depois do primeiro `prompt()`, então guardamos e consumimos uma vez só.
 *
 * DECISÕES
 *  I1 — Já instalado (`display-mode: standalone`) nunca é instalável: oferecer
 *       "Instalar" dentro do app instalado é ruído.
 *  I2 — A recusa do usuário não é erro e não volta a incomodar na mesma sessão.
 *  I3 — Sem evento, nada aparece: nada de banner genérico que não instala.
 *  I4 — Nenhum listener sobrevive ao desmonte.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

/** Shape do `BeforeInstallPromptEvent` (não existe no `lib.dom`). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface UseInstallPromptResult {
  readonly isInstallable: boolean;
  /** Abre o diálogo nativo. `true` quando o usuário aceitou. */
  readonly install: () => Promise<boolean>;
}

function jaInstalado(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches === true;
}

export function useInstallPrompt(): UseInstallPromptResult {
  const eventoRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    if (jaInstalado()) return undefined;

    const aoPoderInstalar = (evento: Event) => {
      evento.preventDefault();
      eventoRef.current = evento as BeforeInstallPromptEvent;
      setIsInstallable(true);
    };
    const aoInstalar = () => {
      eventoRef.current = null;
      setIsInstallable(false);
    };

    window.addEventListener('beforeinstallprompt', aoPoderInstalar);
    window.addEventListener('appinstalled', aoInstalar);
    return () => {
      window.removeEventListener('beforeinstallprompt', aoPoderInstalar);
      window.removeEventListener('appinstalled', aoInstalar);
      eventoRef.current = null;
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    const evento = eventoRef.current;
    if (!evento) return false;
    eventoRef.current = null;
    setIsInstallable(false);
    await evento.prompt();
    const escolha = await evento.userChoice;
    return escolha.outcome === 'accepted';
  }, []);

  return { isInstallable, install };
}
