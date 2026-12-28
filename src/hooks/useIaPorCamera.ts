import { useCallback, useState } from 'react';

const CHAVE = 'visao:ia-por-camera:v1';

function ler(): string[] {
  try {
    const salvo: unknown = JSON.parse(localStorage.getItem(CHAVE) ?? '[]');
    return Array.isArray(salvo) ? salvo.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Em quais câmeras a análise contínua por IA está ligada neste navegador.
 *
 * Começa desligada: cada câmera ligada chama a IA a cada 15 s enquanto o vídeo
 * roda, em cada tela aberta. A análise acontece no navegador de quem assiste,
 * por isso a escolha também é dele.
 */
export function useIaPorCamera() {
  const [ligadas, setLigadas] = useState<string[]>(ler);

  const alternar = useCallback((cameraId: string) => {
    setLigadas((atual) => {
      const nova = atual.includes(cameraId)
        ? atual.filter((id) => id !== cameraId)
        : [...atual, cameraId];
      try {
        localStorage.setItem(CHAVE, JSON.stringify(nova));
      } catch {
        // Sem armazenamento, a escolha vale só até fechar a tela.
      }
      return nova;
    });
  }, []);

  return { ligadas, alternar };
}
