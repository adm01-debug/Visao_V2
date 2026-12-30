/**
 * Dono da câmera, do gravador ou do alerta, conferido na função.
 *
 * Com a chave de serviço a RLS não vale: quem recebe um id no corpo e grava com ela precisa
 * conferir aqui, antes de agir. Passa o dono ou um administrador, a mesma regra das policies
 * de `camera_presets` e `camera_ptz_config`.
 */
export interface ClienteDeServico {
  // Aceita o cliente de qualquer versao do supabase-js usada nas edges.
  // deno-lint-ignore no-explicit-any
  from: (tabela: string) => any;
  // deno-lint-ignore no-explicit-any
  rpc: (funcao: string, args: Record<string, unknown>) => any;
}

const NAO_ENCONTRADO = {
  cameras: 'camera_not_found',
  nvrs: 'nvr_not_found',
  alerts: 'alert_not_found',
} as const;

/** Tabelas em que excluir é arquivar. Arquivado responde como inexistente, até para administrador. */
const ARQUIVAVEIS: readonly string[] = ['cameras', 'nvrs', 'alerts'];

/** `null` quando pode seguir. Erro de leitura lança: nunca libera por falha. */
export async function recusaPorDono(
  admin: ClienteDeServico,
  tabela: keyof typeof NAO_ENCONTRADO,
  id: string,
  userId: string
): Promise<{ error: string; status: 403 | 404 } | null> {
  const { data: item, error } = await admin
    .from(tabela)
    .select(ARQUIVAVEIS.includes(tabela) ? 'user_id, archived_at' : 'user_id')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!item || item.archived_at) return { error: NAO_ENCONTRADO[tabela], status: 404 };
  if (item.user_id === userId) return null;
  const { data: ehAdmin, error: erroPapel } = await admin.rpc('has_role', {
    _user_id: userId,
    _role: 'admin',
  });
  if (erroPapel) throw erroPapel;
  return ehAdmin === true ? null : { error: 'forbidden_not_owner', status: 403 };
}
