/**
 * useFaceRecognitionConfig — lê a configuração de reconhecimento facial que o
 * dono salva em Configurações › Reconhecimento facial.
 *
 * E156: a tela gravava `face_recognition_configs` (camera_id null = regra
 * global do usuário), mas o reconhecimento ao vivo usava 0.6 fixo. O que o
 * usuário ajustava nunca chegava ao detector. Este hook é a ponte única — a
 * mesma linha (`camera_id IS NULL`, mais recente) que `useSettingsData` lê.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const MATCH_THRESHOLD_PADRAO = 0.6;

export type FaceRecognitionConfig = {
  /** Distância máxima aceita entre rostos. Menor = mais rígido. */
  matchThreshold: number;
  enabled: boolean;
  alertOnUnknown: boolean;
  alertCooldown: number;
  maxFacesPerFrame: number;
};

export const CONFIG_PADRAO: FaceRecognitionConfig = {
  matchThreshold: MATCH_THRESHOLD_PADRAO,
  enabled: true,
  alertOnUnknown: false,
  alertCooldown: 60,
  maxFacesPerFrame: 10,
};

/** Converte a linha do banco na configuração usada pelo detector. */
export function configDaLinha(linha: {
  match_threshold?: number | null;
  enabled?: boolean | null;
  alert_on_unknown?: boolean | null;
  alert_cooldown?: number | null;
  max_faces_per_frame?: number | null;
}): FaceRecognitionConfig {
  // `||` e nao `??`: 0 é valor válido no banco mas quebraria a comparação
  // (distância 0 = qualquer rosto casaria), então cai no padrão.
  return {
    matchThreshold: linha.match_threshold || MATCH_THRESHOLD_PADRAO,
    enabled: linha.enabled ?? true,
    alertOnUnknown: linha.alert_on_unknown ?? false,
    alertCooldown: linha.alert_cooldown || CONFIG_PADRAO.alertCooldown,
    maxFacesPerFrame: linha.max_faces_per_frame || CONFIG_PADRAO.maxFacesPerFrame,
  };
}

export function useFaceRecognitionConfig() {
  const [config, setConfig] = useState<FaceRecognitionConfig>(CONFIG_PADRAO);
  const [carregada, setCarregada] = useState(false);

  useEffect(() => {
    let cancelado = false;

    const carregar = async () => {
      try {
        const { data } = await supabase
          .from('face_recognition_configs')
          .select('match_threshold, enabled, alert_on_unknown, alert_cooldown, max_faces_per_frame')
          .is('camera_id', null)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (!cancelado && data) setConfig(configDaLinha(data));
      } catch {
        // Sem config salva a deteccao segue no padrao — nao bloqueia o player.
      } finally {
        if (!cancelado) setCarregada(true);
      }
    };

    void carregar();
    return () => {
      cancelado = true;
    };
  }, []);

  return { config, carregada };
}
