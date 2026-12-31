/**
 * Leitura da senha PTZ com envelope (DEK + KEK), igual ao cofre de stream.
 *
 * N-017: ate esta correcao `camera_ptz_config.password_encrypted` guardava a
 * senha em texto puro -- o nome mentia. Quem le a coluna agora passa por aqui:
 * o valor e `<wrap_dek base64>:<pgp_sym_encrypt base64>` e o RPC do banco
 * (`get_ptz_password`) faz o unwrap e o decrypt.
 *
 * Valor sem `:` e config antiga em claro: recusamos em vez de usar, para que a
 * senha nunca transite em claro e para que o problema apareca no log.
 */

/** So o `rpc` e usado: o worker passa o client admin que ja tem. */
export interface PtzSecretClient {
  rpc: (
    fn: string,
    args: Record<string, unknown>
  ) => PromiseLike<{ data: unknown; error: unknown }>;
}

/** O `encode(..., 'base64')` do Postgres quebra a linha a cada 76 caracteres. */
export function isEnvelopedSecret(raw: unknown): boolean {
  return typeof raw === 'string' && /^[A-Za-z0-9+/=\n]+:[A-Za-z0-9+/=\n]+$/.test(raw);
}

export async function resolvePtzPassword(
  admin: PtzSecretClient,
  cameraId: string,
  raw: unknown
): Promise<string> {
  if (raw === null || raw === undefined || raw === '') return '';
  if (!isEnvelopedSecret(raw)) {
    throw new Error('ptz_password_plaintext_legacy');
  }
  const kek = Deno.env.get('CAMERA_VAULT_KEK_V1') ?? '';
  if (kek.length < 16) throw new Error('kek_not_configured');
  const { data, error } = await admin.rpc('get_ptz_password', {
    p_camera_id: cameraId,
    p_kek: kek,
  });
  if (error) {
    const msg = (error as { message?: string }).message ?? 'unknown';
    throw new Error(`ptz_password_unwrap_failed: ${msg}`);
  }
  return typeof data === 'string' ? data : '';
}
