import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { donoDoRobo } from '../donoDoRobo.ts';

type Conta = { chat: string; token?: string; bloqueadaAte?: string };

function admin(contas: Record<string, Conta>, erro: Error | null = null) {
  return {
    from: () => ({
      select: () => ({
        eq: (_c: string, chat: string) =>
          Promise.resolve({
            data: Object.entries(contas)
              .filter(([, c]) => c.chat === chat)
              .map(([user_id]) => ({ user_id })),
            error: erro,
          }),
      }),
    }),
    rpc: (_f: string, { p_user_id }: { p_user_id: string }) => {
      const token = contas[p_user_id].token;
      return Promise.resolve({ data: token ? [{ bot_token: token }] : [], error: null });
    },
    auth: {
      admin: {
        getUserById: (id: string) =>
          Promise.resolve({
            data: { user: { id, banned_until: contas[id].bloqueadaAte } },
            error: null,
          }),
      },
    },
  } as unknown as Parameters<typeof donoDoRobo>[0];
}

const BIA = { chat: '10', token: '111111:abc' };

Deno.test('robô e chat da mesma conta: devolve a conta e o token dela', async () => {
  const contas = { bia: BIA, caio: { chat: '20', token: '222222:def' } };
  assertEquals(await donoDoRobo(admin(contas), '111111', '10'), {
    userId: 'bia',
    token: '111111:abc',
  });
});

Deno.test('sem conta para o par robô e chat: ninguém', async () => {
  assertEquals(await donoDoRobo(admin({ bia: BIA }), '111111', '99'), null);
  assertEquals(await donoDoRobo(admin({ bia: BIA }), '222222', '10'), null);
  assertEquals(await donoDoRobo(admin({ bia: { chat: '10' } }), '111111', '10'), null);
});

Deno.test('duas contas com o mesmo par: ninguém', async () => {
  assertEquals(await donoDoRobo(admin({ bia: BIA, ana: { ...BIA } }), '111111', '10'), null);
});

Deno.test('conta bloqueada não é atendida; bloqueio vencido, sim', async () => {
  const ate = (dias: number) => new Date(Date.now() + dias * 864e5).toISOString();
  assertEquals(
    await donoDoRobo(admin({ bia: { ...BIA, bloqueadaAte: ate(1) } }), '111111', '10'),
    null
  );
  assertEquals(
    (await donoDoRobo(admin({ bia: { ...BIA, bloqueadaAte: ate(-1) } }), '111111', '10'))?.userId,
    'bia'
  );
});

Deno.test('falha de leitura lança', async () => {
  await assertRejects(() => donoDoRobo(admin({ bia: BIA }, new Error('fora')), '111111', '10'));
});
