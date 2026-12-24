import { useEffect, useState } from 'react';
import {
  sustentarDeteccoes,
  HOLD_MAX_PADRAO_MS,
  type DeteccaoSustentada,
} from '@/lib/vision/detectionHold';

const INTERVALO_IDADE_MS = 1000;

/**
 * Segura a ultima lista de deteccoes por ate `holdMaxMs` enquanto o detector
 * nao entrega nada novo, recalculando a idade a cada segundo (N-114).
 *
 * Lista vazia continua vazia: "nada detectado" e resposta, nao ausencia de
 * resposta, e deve chegar a tela na hora. O hold serve ao intervalo entre o
 * pedido e a resposta.
 *
 * `ativo=false` (camera pausada, face desligada) descarta o estado segurado.
 */
export function useDetectionHold<T>(
  detections: T[],
  ativo = true,
  holdMaxMs: number = HOLD_MAX_PADRAO_MS
): DeteccaoSustentada<T>[] {
  const [agora, setAgora] = useState(() => Date.now());
  const [anterior, setAnterior] = useState<{ lista: T[]; desde: number } | null>(null);

  const vazia = detections.length === 0;
  const listaAtual = vazia || !ativo ? null : detections;

  if (listaAtual && listaAtual !== anterior?.lista) {
    setAnterior({ lista: listaAtual, desde: Date.now() });
  }
  if ((!ativo || vazia) && anterior !== null) {
    setAnterior(null);
  }

  useEffect(() => {
    if (vazia || !ativo) return;
    const timer = setInterval(() => setAgora(Date.now()), INTERVALO_IDADE_MS);
    return () => clearInterval(timer);
  }, [vazia, ativo]);

  if (!anterior) return [];
  return sustentarDeteccoes(anterior.lista, listaAtual, anterior.desde, agora, holdMaxMs);
}
