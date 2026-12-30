/**
 * VISÃO — Câmera desarmada não dispara aviso nem gravação (E069).
 *
 * `arm_disarm_states` guarda uma linha por câmera com `state` em
 * 'armed' | 'disarmed' | 'scheduled'. A regra é conservadora de propósito:
 * só está desarmada quando existe linha E o estado é 'disarmed'. Câmera sem
 * linha, com 'armed' ou com 'scheduled' continua valendo como armada — tratar
 * ausência como desarmada faria câmera recém-cadastrada parar de avisar.
 */

export type EstadoArme = 'armed' | 'disarmed' | 'scheduled';

/** Cliente mínimo (service role) — evita dependência do tipo gerado. */
export interface SupabaseLike {
  from(table: string): {
    select(cols: string): {
      eq(
        col: string,
        val: string
      ): {
        // O PostgrestBuilder é thenable, não Promise: declarar Promise quebra
        // com o cliente real do supabase-js.
        maybeSingle(): PromiseLike<{ data: unknown; error: { message: string } | null }>;
      };
    };
  };
}

/**
 * Devolve `true` só quando a câmera tem linha com `state = 'disarmed'`.
 * Falha de leitura devolve `false` (assume armada): um erro de banco não pode
 * silenciar aviso de segurança.
 */
export async function cameraDesarmada(
  supabase: SupabaseLike,
  cameraId: string | null | undefined
): Promise<boolean> {
  if (!cameraId) return false;
  const { data, error } = await supabase
    .from('arm_disarm_states')
    .select('state')
    .eq('camera_id', cameraId)
    .maybeSingle();
  if (error) return false;
  const estado = (data as { state?: string | null } | null)?.state;
  return estado === 'disarmed';
}

/** Motivo gravado em `rule_action_log` quando a ação é pulada. */
export const MOTIVO_DESARMADA = 'Câmera desarmada';

/**
 * Ação que avisa ou grava é pulada com a câmera desarmada. As ações de
 * segurança (`lockdown`, `alert`) não passam por aqui de propósito.
 */
export function acaoSujeitaAoArme(action: string): boolean {
  return action === 'notify' || action === 'record';
}
