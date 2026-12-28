import { assert, assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { convidarPessoa, type ClienteDoServidor } from '../../admin-users/convite.ts';
import { adminUsersInviteSchema } from '../validation.ts';

const APP = 'https://app.exemplo';
type Erro = { message: string; code?: string } | null;

function servidorDeTeste(erros: { link?: Erro; papel?: Erro; auditoria?: Erro } = {}) {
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
