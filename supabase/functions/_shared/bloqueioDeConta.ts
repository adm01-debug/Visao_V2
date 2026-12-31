/**
 * Conta bloqueada no lugar de conta excluída: a pessoa deixa de entrar, e câmeras, gravações,
 * alertas e histórico continuam guardados. Quem reativa é um administrador.
 */

/** O servidor de login só bloqueia por prazo; cem anos faz o papel de "até alguém reativar". */
export const SEM_PRAZO = '876000h';
/** Valor com que o servidor de login desfaz o bloqueio. */
const DESBLOQUEIO = 'none';

export interface ContaDeAcesso {
  id: string;
  banned_until?: string | null;
}

export const contaBloqueada = (conta: ContaDeAcesso, agora = Date.now()): boolean =>
  Boolean(conta.banned_until) && Date.parse(conta.banned_until as string) > agora;

interface Erro {
  message: string;
  code?: string;
}

/** O pedaço do cliente do servidor que o bloqueio usa. */
export interface ServidorDeContas {
  auth: {
    admin: {
      getUserById(
        id: string
      ): Promise<{ data: { user: ContaDeAcesso | null }; error: Erro | null }>;
      updateUserById(id: string, dados: { ban_duration: string }): Promise<{ error: Erro | null }>;
    };
  };
  from(tabela: string): {
    select(colunas: string): {
      eq(
        coluna: string,
        valor: string
      ): PromiseLike<{ data: { user_id: string }[] | null; error: Erro | null }>;
    };
    insert(linha: Record<string, unknown>): PromiseLike<{ error: Erro | null }>;
  };
}

export interface Resultado {
  status: number;
  corpo: Record<string, unknown>;
}

async function lerConta(servidor: ServidorDeContas, id: string): Promise<ContaDeAcesso | null> {
  const { data, error } = await servidor.auth.admin.getUserById(id);
  if (error && error.code !== 'user_not_found') throw new Error(`conta: ${error.message}`);
  return data?.user ?? null;
}

/** Se a única conta de administrador se bloqueasse, ninguém reativaria ninguém. */
async function unicoAdministradorAtivo(servidor: ServidorDeContas, id: string): Promise<boolean> {
  const { data, error } = await servidor.from('user_roles').select('user_id').eq('role', 'admin');
  if (error) throw new Error(`administradores: ${error.message}`);
  const administradores = (data ?? []).map((linha) => linha.user_id);
  if (!administradores.includes(id)) return false;
  for (const outro of administradores.filter((a) => a !== id)) {
    const conta = await lerConta(servidor, outro);
    if (conta && !contaBloqueada(conta)) return false;
  }
  return true;
}

/** O registro vem antes da mudança: sem ele, nada muda. */
async function registrarEMudar(
  servidor: ServidorDeContas,
  registro: { user_id: string; action: string; entity_id: string },
  duracao: string
): Promise<void> {
  const auditoria = await servidor.from('audit_logs').insert({ ...registro, entity_type: 'users' });
  if (auditoria.error) throw new Error(`auditoria: ${auditoria.error.message}`);
  const { error } = await servidor.auth.admin.updateUserById(registro.entity_id, {
    ban_duration: duracao,
  });
  if (error) throw new Error(`acesso: ${error.message}`);
}

/** Pedido da própria pessoa em Meu Perfil. Não apaga nada. */
export async function bloquearPropriaConta(
  servidor: ServidorDeContas,
  id: string
): Promise<Resultado> {
  if (await unicoAdministradorAtivo(servidor, id)) {
    return {
      status: 409,
      corpo: {
        error:
          'Você é a única conta de administrador ativa. Dê esse papel a outra pessoa antes de desativar a sua.',
      },
    };
  }
  await registrarEMudar(
    servidor,
    { user_id: id, action: 'user_self_blocked', entity_id: id },
    SEM_PRAZO
  );
  return {
    status: 200,
    corpo: {
      success: true,
      blocked: true,
      message: 'Seu acesso foi bloqueado. Nenhum dado foi apagado.',
    },
  };
}

/** Só chamar depois de conferir que `quem` é administrador. */
export async function reativarConta(
  servidor: ServidorDeContas,
  id: string,
  quem: string
): Promise<Resultado> {
  const conta = await lerConta(servidor, id);
  if (!conta) return { status: 404, corpo: { error: 'Conta não encontrada.' } };
  if (!contaBloqueada(conta)) {
    return { status: 409, corpo: { error: 'Essa conta já está ativa.' } };
  }
  await registrarEMudar(
    servidor,
    { user_id: quem, action: 'user_unblocked', entity_id: id },
    DESBLOQUEIO
  );
  return { status: 200, corpo: { success: true, user_id: id } };
}
