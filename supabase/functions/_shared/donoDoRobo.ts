import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export interface DonoDoRobo {
  userId: string;
  token: string;
}

/**
 * A conta que cadastrou este robô com este chat. O robô responde só o que ela vê com o próprio
 * login. `null` quando não há exatamente uma, ou quando ela está bloqueada. Erro de leitura lança.
 */
export async function donoDoRobo(
  admin: SupabaseClient,
  botId: string,
  chatId: string
): Promise<DonoDoRobo | null> {
  const { data: contas, error } = await admin
    .from('telegram_user_settings')
    .select('user_id')
    .eq('chat_id', chatId);
  if (error) throw error;

  const donos: DonoDoRobo[] = [];
  for (const { user_id: userId } of (contas ?? []) as { user_id: string }[]) {
    const { data, error: erro } = await admin.rpc('telegram_credential_para_envio', {
      p_user_id: userId,
    });
    if (erro) throw erro;
    const linha = (Array.isArray(data) ? data[0] : data) as { bot_token?: string } | null;
    const token = linha?.bot_token ?? '';
    if (token.startsWith(`${botId}:`)) donos.push({ userId, token });
  }
  if (donos.length !== 1) return null;

  const { data: conta, error: erroConta } = await admin.auth.admin.getUserById(donos[0].userId);
  if (erroConta) throw erroConta;
  const ate = (conta.user as { banned_until?: string } | null)?.banned_until;
  return !conta.user || (ate && Date.parse(ate) > Date.now()) ? null : donos[0];
}
