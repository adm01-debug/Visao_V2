import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  bloquearPropriaConta,
  contaBloqueada,
  reativarConta,
  SEM_PRAZO,
  type ContaDeAcesso,
  type ServidorDeContas,
} from '../bloqueioDeConta.ts';
import { adminUsersUnblockSchema } from '../validation.ts';

type Erro = { message: string; code?: string } | null;
const LONGE = '2126-01-01T00:00:00Z';

function servidorDeTeste(
  contas: ContaDeAcesso[],
  admins: string[],
  erros: { papeis?: Erro; auditoria?: Erro; acesso?: Erro; conta?: Erro } = {}
) {
  const escritas: unknown[] = [];
  const servidor: ServidorDeContas = {
    auth: {
      admin: {
        getUserById: (id) => {
          const user = contas.find((c) => c.id === id) ?? null;
          const naoAchou = user ? null : { message: 'User not found', code: 'user_not_found' };
          return Promise.resolve({ data: { user }, error: erros.conta ?? naoAchou });
        },
        updateUserById: (id, dados) => {
          escritas.push(['acesso', id, dados]);
          return Promise.resolve({ error: erros.acesso ?? null });
        },
      },
    },
    from: (tabela) => ({
      select: () => ({
        eq: () =>
          Promise.resolve({
            data: erros.papeis ? null : admins.map((user_id) => ({ user_id })),
            error: erros.papeis ?? null,
          }),
      }),
      insert: (linha) => {
        escritas.push([tabela, linha]);
        return Promise.resolve({ error: erros.auditoria ?? null });
      },
    }),
  };
  return { servidor, escritas };
}

const registro = (user_id: string, action: string, entity_id: string) => [
  'audit_logs',
  { user_id, action, entity_id, entity_type: 'users' },
];

Deno.test('conta bloqueada é a que tem prazo no futuro', () => {
  assertEquals(contaBloqueada({ id: 'a' }), false);
  assertEquals(contaBloqueada({ id: 'a', banned_until: null }), false);
  assertEquals(contaBloqueada({ id: 'a', banned_until: '2020-01-01T00:00:00Z' }), false);
  assertEquals(contaBloqueada({ id: 'a', banned_until: LONGE }), true);
});

Deno.test('bloqueio: registra, bloqueia e não faz mais nada', async () => {
  const { servidor, escritas } = servidorDeTeste([{ id: 'p' }, { id: 'adm' }], ['adm']);
  const { status, corpo } = await bloquearPropriaConta(servidor, 'p');
  assertEquals([status, corpo.blocked], [200, true]);
  assertEquals(escritas, [
    registro('p', 'user_self_blocked', 'p'),
    ['acesso', 'p', { ban_duration: SEM_PRAZO }],
  ]);
});

Deno.test('bloqueio: administrador sai se houver outro ativo', async () => {
  const { servidor } = servidorDeTeste([{ id: 'a1' }, { id: 'a2' }], ['a1', 'a2']);
  assertEquals((await bloquearPropriaConta(servidor, 'a1')).status, 200);
});

Deno.test('bloqueio: única conta de administrador ativa é recusada sem escrever nada', async () => {
  const bloqueado = { id: 'a2', banned_until: LONGE };
  for (const [contas, admins] of [
    [[{ id: 'a1' }], ['a1']],
    [
      [{ id: 'a1' }, bloqueado],
      ['a1', 'a2'],
    ],
    [[{ id: 'a1' }], ['a1', 'sumiu']],
  ] as [ContaDeAcesso[], string[]][]) {
    const { servidor, escritas } = servidorDeTeste(contas, admins);
    assertEquals((await bloquearPropriaConta(servidor, 'a1')).status, 409);
    assertEquals(escritas, []);
  }
});

Deno.test('bloqueio: sem ler os papéis ou sem registrar, o acesso não muda', async () => {
  for (const erros of [
    { papeis: { message: 'x' } },
    { auditoria: { message: 'x' } },
    { conta: { message: 'x', code: 'outro' } },
  ]) {
    const { servidor, escritas } = servidorDeTeste(
      [{ id: 'a1' }, { id: 'a2' }],
      ['a1', 'a2'],
      erros
    );
    await assertRejects(() => bloquearPropriaConta(servidor, 'a1'), Error);
    assertEquals(
      escritas.some((e) => (e as unknown[])[0] === 'acesso'),
      false
    );
  }
});

Deno.test('bloqueio: falha do servidor de login vira erro, não sucesso', async () => {
  const { servidor } = servidorDeTeste([{ id: 'p' }], [], { acesso: { message: 'fora' } });
  await assertRejects(() => bloquearPropriaConta(servidor, 'p'), Error, 'acesso: fora');
});

Deno.test('reativar: só conta bloqueada, com registro de quem reativou', async () => {
  const contas = [{ id: 'p', banned_until: LONGE }, { id: 'ativa' }];
  const { servidor, escritas } = servidorDeTeste(contas, []);
  assertEquals((await reativarConta(servidor, 'ativa', 'adm')).status, 409);
  assertEquals((await reativarConta(servidor, 'ninguem', 'adm')).status, 404);
  assertEquals(escritas, []);
  assertEquals((await reativarConta(servidor, 'p', 'adm')).status, 200);
  assertEquals(escritas, [
    registro('adm', 'user_unblocked', 'p'),
    ['acesso', 'p', { ban_duration: 'none' }],
  ]);
});

Deno.test('reativar: o pedido exige a ação e um identificador válido', () => {
  const user_id = crypto.randomUUID();
  assertEquals(adminUsersUnblockSchema.safeParse({ action: 'unblock', user_id }).success, true);
  assertEquals(
    adminUsersUnblockSchema.safeParse({ action: 'unblock', user_id: 'x' }).success,
    false
  );
  assertEquals(adminUsersUnblockSchema.safeParse({ user_id }).success, false);
});
