import type { Database } from '@/integrations/supabase/types';

type CameraStatus = Database['public']['Enums']['camera_status'];

/**
 * A câmera está transmitindo? `alert` e `warning` (atenção) são câmeras no ar com algo a olhar;
 * só `offline` está fora. Comparar com `online`/`alert` à mão deixava a câmera em atenção como OFFLINE.
 */
export function cameraNoAr(status: CameraStatus | null | undefined): boolean {
  return Boolean(status) && status !== 'offline';
}
