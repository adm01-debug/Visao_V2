/**
 * N-221 — pull-to-refresh sem assumir o scroll da tela.
 *
 * O componente `ui/mobile/PullToRefresh.tsx` exige um container com
 * `overflow-auto` próprio (`scrollTop`), e as telas vivas rolam no documento
 * (`PageContent` não tem overflow). Por isso ele ficou órfão: montar
 * aquele container obrigaria a trocar o dono da rolagem vertical de todas as
 * telas mobile.
 *
 * Este hook entrega a mesma API documentada em `docs/MOBILE_GUIDE.md` (gesto de
 * puxar para atualizar) ouvindo `window` e só engatando quando o documento
 * está no topo — a rolagem continua nativa, sem `preventDefault` e sem
 * container novo.
 *
 * Uso: `const { progress, isRefreshing } = usePullToRefresh({ onRefresh });`
 * O gesto dispara `onRefresh` ao passar do limiar e nunca dispara duas vezes
 * durante a mesma atualização.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export interface UsePullToRefreshOptions {
  onRefresh: () => void | Promise<void>;
  /** Distância (px) de arrasto para disparar. */
  threshold?: number;
  /** Ignora o gesto (ex.: enquanto a tela já está carregando). */
  disabled?: boolean;
}

export interface UsePullToRefreshResult {
  /** 0..1 — progresso do arrasto em relação ao limiar. */
  progress: number;
  pullDistance: number;
  isRefreshing: boolean;
}

function primeiroToque(evento: Event): { clientX: number; clientY: number } | null {
  const toques = (
    evento as unknown as { touches?: ArrayLike<{ clientX: number; clientY: number }> }
  ).touches;
  const primeiro = toques?.[0];
  return primeiro ? { clientX: primeiro.clientX, clientY: primeiro.clientY } : null;
}

export function usePullToRefresh({
  onRefresh,
  threshold = 80,
  disabled = false,
}: UsePullToRefreshOptions): UsePullToRefreshResult {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const ativo = useRef(false);
  const ocupado = useRef(false);

  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;

  const encerrar = useCallback(() => {
    startY.current = null;
    ativo.current = false;
    setPullDistance(0);
  }, []);

  useEffect(() => {
    if (disabled) {
      encerrar();
      return;
    }

    const aoIniciar = (evento: Event) => {
      if (ocupado.current) return;
      const toque = primeiroToque(evento);
      if (!toque) return;
      if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) return;
      startY.current = toque.clientY;
      ativo.current = true;
    };

    const aoMover = (evento: Event) => {
      if (!ativo.current || startY.current === null) return;
      const toque = primeiroToque(evento);
      if (!toque) return;
      const delta = toque.clientY - startY.current;
      if (delta <= 0) {
        setPullDistance(0);
        return;
      }
      setPullDistance(Math.min(delta * 0.5, threshold * 1.5));
    };

    const aoTerminar = () => {
      if (!ativo.current) return;
      const distancia = pullDistance;
      encerrar();
      if (distancia < threshold || ocupado.current) return;
      ocupado.current = true;
      setIsRefreshing(true);
      Promise.resolve(onRefreshRef.current())
        .catch(() => undefined)
        .finally(() => {
          ocupado.current = false;
          setIsRefreshing(false);
        });
    };

    window.addEventListener('touchstart', aoIniciar, { passive: true });
    window.addEventListener('touchmove', aoMover, { passive: true });
    window.addEventListener('touchend', aoTerminar, { passive: true });
    window.addEventListener('touchcancel', encerrar, { passive: true });
    return () => {
      window.removeEventListener('touchstart', aoIniciar);
      window.removeEventListener('touchmove', aoMover);
      window.removeEventListener('touchend', aoTerminar);
      window.removeEventListener('touchcancel', encerrar);
    };
  }, [disabled, encerrar, pullDistance, threshold]);

  return {
    progress: Math.min(pullDistance / threshold, 1),
    pullDistance,
    isRefreshing,
  };
}

export default usePullToRefresh;
