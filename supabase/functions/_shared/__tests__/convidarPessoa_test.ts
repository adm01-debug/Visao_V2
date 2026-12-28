import { assert, assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  convidarPessoa,
  convitePendente,
  novoLinkDeConvite,
  type ClienteDoServidor,
  type Conta,
} from '../../admin-users/convite.ts';
import { adminUsersInviteSchema, adminUsersNewLinkSchema } from '../validation.ts';

const APP = 'https://app.exemplo';
type Erro = { message: string; code?: string } | null;

function servidorDeTeste(
  erros: { link?: Erro; papel?: Erro; auditoria?: Erro } = {},
  conta: Conta | null = null
) {
  const chamadas: unknown[] = [];
  const servidor: ClienteDoServidor = {
    auth: {
      admin: {
        generateLink: (pedido) => {
          chamadas.push(['link', pedido]);
          return Promise.resolve({
            data: erros.link
              ? { user: null, properties: null }
              : { user: { id: 'nova' }, properties: { hashed_token: 'abc123' } },
            error: erros.link ?? null,
          });
        },
        getUserById: () =>
          Promise.resolve({
            data: { user: conta },
            error: conta ? null : { message: 'User not found', code: 'user_not_found' },
          }),
      },
    },
    rpc: (nome, args) => {
      chamadas.push([nome, args]);
      return Promise.resolve({ error: erros.papel ?? null });
    },
    from: (tabela) => ({
      insert: (linha) => {
        chamadas.push([tabela, linha]);
        return Promise.resolve({ error: erros.auditoria ?? null });
      },
    }),
  };
  return { servidor, chamadas };
}

const pedido = { email: 'ana@exemplo.com', full_name: 'Ana', role: 'operator' as const };

Deno.test(
  'convite: cria a conta, dá o papel, registra quem convidou e devolve o link',
  async () => {
    const { servidor, chamadas } = servidorDeTeste();
    const { status, corpo } = await convidarPessoa(servidor, pedido, 'admin-1', APP);
    assertEquals(status, 200);
    assertEquals(corpo, { user_id: 'nova', link: `${APP}/reset-password#convite=abc123` });
    assertEquals(chamadas, [
      [
        'link',
        { type: 'invite', email: 'ana@exemplo.com', options: { data: { full_name: 'Ana' } } },
      ],
      [
        'replace_user_role',
        { _target_user_id: 'nova', _new_role: 'operator', _admin_id: 'admin-1' },
      ],
      [
        'audit_logs',
        {
          user_id: 'admin-1',
          action: 'user_invited',
          entity_type: 'users',
          entity_id: 'nova',
          new_values: { role: 'operator' },
        },
      ],
    ]);
  }
);

Deno.test('convite: quem já tem conta não é convidado nem muda de papel', async () => {
  const { servidor, chamadas } = servidorDeTeste({
    link: { message: 'already registered', code: 'email_exists' },
  });
  const { status } = await convidarPessoa(servidor, pedido, 'admin-1', APP);
  assertEquals(status, 409);
  assertEquals(chamadas.length, 1);
});

Deno.test('convite: falha no papel ou na auditoria não devolve link', async () => {
  for (const erros of [{ papel: { message: 'x' } }, { auditoria: { message: 'x' } }]) {
    const { servidor } = servidorDeTeste(erros);
    await assertRejects(() => convidarPessoa(servidor, pedido, 'admin-1', APP), Error);
  }
});

Deno.test('convite: o corpo aceita só e-mail e papel válidos', () => {
  const ok = adminUsersInviteSchema.safeParse({
    action: 'invite',
    email: ' Ana@Exemplo.com ',
    role: 'viewer',
  });
  assert(ok.success);
  assertEquals(ok.data.email, 'ana@exemplo.com');
  for (const ruim of [
    { action: 'invite', email: 'ana', role: 'viewer' },
    { action: 'invite', email: 'ana@exemplo.com', role: 'dono' },
    { action: 'invite', email: 'ana@exemplo.com' },
  ]) {
    assertEquals(adminUsersInviteSchema.safeParse(ruim).success, false);
  }
});

const convidada: Conta = {
  id: 'nova',
  email: 'ana@exemplo.com',
  invited_at: '2026-12-28T12:00:00Z',
  user_metadata: { full_name: 'Ana' },
};

Deno.test('novo link: não muda o papel, registra e serve a quem já gastou o convite', async () => {
  const { servidor, chamadas } = servidorDeTeste({}, convidada);
  const { status, corpo } = await novoLinkDeConvite(servidor, 'nova', 'admin-1', APP);
  assertEquals(status, 200);
  assertEquals(corpo, {
    user_id: 'nova',
    link: `${APP}/reset-password#convite=abc123&tipo=recovery`,
  });
  assertEquals(chamadas, [
    ['link', { type: 'recovery', email: 'ana@exemplo.com' }],
    [
      'audit_logs',
      {
        user_id: 'admin-1',
        action: 'user_invite_renewed',
        entity_type: 'users',
        entity_id: 'nova',
      },
    ],
  ]);
});

Deno.test('novo link: só para convidada sem senha; ninguém mais recebe link', async () => {
  const recusas: [Conta | null, number][] = [
    [{ ...convidada, user_metadata: { senha_criada: true } }, 409],
    [{ ...convidada, invited_at: null }, 409],
    [{ id: 'antiga', email: 'velha@exemplo.com' }, 409],
    [null, 404],
  ];
  for (const [conta, esperado] of recusas) {
    const { servidor, chamadas } = servidorDeTeste({}, conta);
    const { status, corpo } = await novoLinkDeConvite(servidor, 'x', 'admin-1', APP);
    assertEquals(status, esperado);
    assertEquals(corpo.link, undefined);
    assertEquals(chamadas.length, 0);
  }
  assert(convitePendente(convidada));
});

Deno.test(
  'novo link: falha na auditoria não devolve link, e o corpo pede uma conta válida',
  async () => {
    const { servidor } = servidorDeTeste({ auditoria: { message: 'x' } }, convidada);
    await assertRejects(() => novoLinkDeConvite(servidor, 'nova', 'admin-1', APP), Error);
    assertEquals(
      adminUsersNewLinkSchema.safeParse({ action: 'new_link', user_id: 'nova' }).success,
      false
    );
  }
);
