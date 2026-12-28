/**
 * Convite de pessoa nova. O cadastro público é fechado e o projeto não tem servidor de e-mail:
 * o administrador gera o link na tela e o entrega à pessoa.
 *
 * O link abre a tela de senha do app, e não o endereço de verificação do servidor de login. Esse
 * endereço gasta o convite no primeiro acesso, inclusive no da prévia do WhatsApp.
 */
export type Papel = 'admin' | 'manager' | 'operator' | 'viewer';

export interface PedidoDeConvite {
  email: string;
  full_name?: string;
  role: Papel;
}

/** O que o servidor de login devolve de uma conta e interessa ao convite. */
export interface Conta {
  id: string;
  email?: string;
  invited_at?: string | null;
  user_metadata?: Record<string, unknown> | null;
}

/**
 * Convidada que ainda não criou a senha. `last_sign_in_at` não serve de prova: usar o link já conta
 * como entrada, mesmo que a senha não tenha sido gravada. `senha_criada` é gravado pela tela junto
 * com a senha, na mesma chamada. Conta que não nasceu de convite nunca é pendente.
 */
export const convitePendente = (conta: Conta): boolean =>
  Boolean(conta.invited_at) && conta.user_metadata?.senha_criada !== true;

interface Erro {
  message: string;
  code?: string;
}

/** O pedaço do cliente do servidor que o convite usa. */
export interface ClienteDoServidor {
  auth: {
    admin: {
      generateLink(pedido: {
        type: 'invite' | 'recovery';
        email: string;
        options?: { data?: Record<string, unknown> };
      }): Promise<{
        data: { user: { id: string } | null; properties: { hashed_token: string } | null };
        error: Erro | null;
      }>;
      getUserById(id: string): Promise<{ data: { user: Conta | null }; error: Erro | null }>;
    };
  };
  rpc(nome: string, args: Record<string, unknown>): PromiseLike<{ error: Erro | null }>;
  from(tabela: string): {
    insert(linha: Record<string, unknown>): PromiseLike<{ error: Erro | null }>;
  };
}

export interface ResultadoDoConvite {
  status: number;
  corpo: Record<string, unknown>;
}

export async function convidarPessoa(
  servidor: ClienteDoServidor,
  pedido: PedidoDeConvite,
  quemConvida: string,
  enderecoDoApp: string
): Promise<ResultadoDoConvite> {
  const { data, error } = await servidor.auth.admin.generateLink({
    type: 'invite',
    email: pedido.email,
    ...(pedido.full_name ? { options: { data: { full_name: pedido.full_name } } } : {}),
  });
  if (error?.code === 'email_exists') {
    return {
      status: 409,
      corpo: { error: 'Essa pessoa já está na lista. Mude o papel ou gere um novo link por lá.' },
    };
  }
  if (error) throw new Error(`convite: ${error.message}`);
  const convite = data.properties?.hashed_token;
  const userId = data.user?.id;
  if (!convite || !userId) throw new Error('convite: o servidor de login não devolveu o link');

  // Conta nova nasce como visualizador (handle_new_user_role).
  const papel = await servidor.rpc('replace_user_role', {
    _target_user_id: userId,
    _new_role: pedido.role,
    _admin_id: quemConvida,
  });
  if (papel.error) throw new Error(`papel do convite: ${papel.error.message}`);

  const auditoria = await servidor.from('audit_logs').insert({
    user_id: quemConvida,
    action: 'user_invited',
    entity_type: 'users',
    entity_id: userId,
    new_values: { role: pedido.role },
  });
  if (auditoria.error) throw new Error(`auditoria do convite: ${auditoria.error.message}`);

  return {
    status: 200,
    // No fragmento (#), o convite não vai para o registro de acesso do site.
    corpo: { user_id: userId, link: `${enderecoDoApp}/reset-password#convite=${convite}` },
  };
}

/**
 * Outro link para conta convidada que ainda não criou a senha. O papel não muda. O convite original
 * só vale para conta não confirmada; a troca de senha (`recovery`) vale nos dois casos.
 */
export async function novoLinkDeConvite(
  servidor: ClienteDoServidor,
  userId: string,
  quemConvida: string,
  enderecoDoApp: string
): Promise<ResultadoDoConvite> {
  const { data: achada, error: erroConta } = await servidor.auth.admin.getUserById(userId);
  if (erroConta && erroConta.code !== 'user_not_found') {
    throw new Error(`conta do convite: ${erroConta.message}`);
  }
  const conta = achada?.user;
  if (!conta?.email) return { status: 404, corpo: { error: 'Conta não encontrada.' } };
  if (!convitePendente(conta)) {
    return { status: 409, corpo: { error: 'Essa pessoa já criou a senha.' } };
  }

  const { data, error } = await servidor.auth.admin.generateLink({
    type: 'recovery',
    email: conta.email,
  });
  if (error) throw new Error(`novo link: ${error.message}`);
  const convite = data.properties?.hashed_token;
  if (!convite) throw new Error('novo link: o servidor de login não devolveu o link');

  const auditoria = await servidor.from('audit_logs').insert({
    user_id: quemConvida,
    action: 'user_invite_renewed',
    entity_type: 'users',
    entity_id: userId,
  });
  if (auditoria.error) throw new Error(`auditoria do convite: ${auditoria.error.message}`);

  return {
    status: 200,
    corpo: {
      user_id: userId,
      link: `${enderecoDoApp}/reset-password#convite=${convite}&tipo=recovery`,
    },
  };
}
