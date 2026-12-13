import { useCallback, useEffect, useRef, useState } from 'react';
import { IDLE_ACTIVITY_EVENTS, idleMinutesLeft, shouldWarnIdle } from '@/lib/auth/sessionIdle';

/** Chave compartilhada entre abas: atividade em uma aba renova o prazo das outras. */
export const IDLE_STORAGE_KEY = 'visao:session-last-activity';

/** Intervalo de checagem. 1s é o suficiente para exibir a contagem regressiva. */
const TICK_MS = 1000;

/** Atividade repetida (mousemove) não precisa regravar o storage a cada evento. */
const ACTIVITY_THROTTLE_MS = 1000;

interface UseIdleTimeoutOptions {
  /** Desligado enquanto não há usuário logado ou quando o timeout é 0. */
  enabled: boolean;
  timeoutMinutes: number;
  warningMinutes?: number;
  storageKey?: string;
}

interface IdleTimeoutState {
  warning: boolean;
  expired: boolean;
  secondsLeft: number;
  keepAlive: () => void;
}

function readStored(storageKey: string): number | null {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function writeStored(storageKey: string, at: number): void {
  try {
    window.localStorage.setItem(storageKey, String(at));
  } catch {
    /* storage bloqueado (modo restrito): a regra funciona só nesta aba */
  }
}

/**
 * Prazo de sessão por inatividade (N-157). Puro no cálculo (`sessionIdle.ts`),
 * aqui só se observa atividade e se conta o tempo.
 */
export function useIdleTimeout({
  enabled,
  timeoutMinutes,
  warningMinutes = 2,
  storageKey = IDLE_STORAGE_KEY,
}: UseIdleTimeoutOptions): IdleTimeoutState {
  const lastActivityRef = useRef<number>(0);
  const [warning, setWarning] = useState(false);
  const [expired, setExpired] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const record = useCallback(() => {
    const now = Date.now();
    if (now - lastActivityRef.current < ACTIVITY_THROTTLE_MS) return;
    lastActivityRef.current = now;
    writeStored(storageKey, now);
    setWarning(false);
    setExpired(false);
  }, [storageKey]);

  useEffect(() => {
    if (!enabled || timeoutMinutes <= 0) {
      setWarning(false);
      setExpired(false);
      setSecondsLeft(0);
      return;
    }

    const now = Date.now();
    const stored = readStored(storageKey);
    lastActivityRef.current = stored && stored <= now ? stored : now;
    if (!stored) writeStored(storageKey, now);

    const onActivity = () => record();
    for (const event of IDLE_ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true });
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey || !event.newValue) return;
      const incoming = Number(event.newValue);
      if (!Number.isFinite(incoming) || incoming <= lastActivityRef.current) return;
      lastActivityRef.current = incoming;
      setWarning(false);
      setExpired(false);
    };
    window.addEventListener('storage', onStorage);

    const tick = () => {
      const left = idleMinutesLeft(lastActivityRef.current, Date.now(), timeoutMinutes);
      if (left <= 0) {
        setSecondsLeft(0);
        setWarning(false);
        setExpired(true);
        return;
      }
      setSecondsLeft(Math.ceil(left * 60));
      setWarning(
        shouldWarnIdle(lastActivityRef.current, Date.now(), timeoutMinutes, warningMinutes)
      );
    };

    tick();
    const timer = window.setInterval(tick, TICK_MS);

    return () => {
      window.clearInterval(timer);
      for (const event of IDLE_ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity);
      }
      window.removeEventListener('storage', onStorage);
    };
  }, [enabled, timeoutMinutes, warningMinutes, storageKey, record]);

  const keepAlive = useCallback(() => {
    lastActivityRef.current = 0;
    record();
  }, [record]);

  return { warning, expired, secondsLeft, keepAlive };
}
