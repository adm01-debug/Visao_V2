import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { recusaPorDono, type ClienteDeServico } from '../donoDoRecurso.ts';

function admin(
  item: { user_id: string; archived_at?: string | null } | null,
  ehAdmin: unknown = false,
  erros: { leitura?: Error; papel?: Error } = {}
) {
  const pedidos: string[] = [];
  const cliente: ClienteDeServico = {
    from: (tabela) => ({
      select: () => ({
        eq: (_coluna: string, id: string) => ({
          maybeSingle: () => {
            pedidos.push(`${tabela}:${id}`);
            return Promise.resolve({ data: item, error: erros.leitura ?? null });
          },
        }),
      }),
    }),
    rpc: (funcao, args) => {
      pedidos.push(`${funcao}:${args._user_id}:${args._role}`);
      return Promise.resolve({ data: ehAdmin, error: erros.papel ?? null });
    },
  };
  return { cliente, pedidos };
}

Deno.test('o dono passa sem consultar papel', async () => {
  const { cliente, pedidos } = admin({ user_id: 'u1' });
  assertEquals(await recusaPorDono(cliente, 'cameras', 'c1', 'u1'), null);
  assertEquals(pedidos, ['cameras:c1']);
});

Deno.test('outro usuário só passa sendo administrador', async () => {
  const negado = { error: 'forbidden_not_owner', status: 403 as const };
  assertEquals(
    await recusaPorDono(admin({ user_id: 'u1' }, true).cliente, 'cameras', 'c', 'u2'),
    null
  );
  for (const papel of [false, null, undefined, 'true']) {
    const { cliente } = admin({ user_id: 'u1' }, papel);
    assertEquals(await recusaPorDono(cliente, 'cameras', 'c', 'u2'), negado);
  }
});

Deno.test('item inexistente responde 404, até para administrador', async () => {
  const { cliente } = admin(null, true);
  assertEquals(await recusaPorDono(cliente, 'cameras', 'c', 'u'), {
    error: 'camera_not_found',
    status: 404,
  });
  assertEquals((await recusaPorDono(cliente, 'nvrs', 'n', 'u'))?.error, 'nvr_not_found');
  assertEquals((await recusaPorDono(cliente, 'alerts', 'a', 'u'))?.error, 'alert_not_found');
});

Deno.test('item arquivado responde 404, para o dono e para administrador', async () => {
  const arquivada = { user_id: 'u1', archived_at: '2026-12-29T00:00:00Z' };
  const naoAchou = { error: 'camera_not_found', status: 404 as const };
  assertEquals(await recusaPorDono(admin(arquivada).cliente, 'cameras', 'c', 'u1'), naoAchou);
  assertEquals(await recusaPorDono(admin(arquivada, true).cliente, 'cameras', 'c', 'u2'), naoAchou);
  assertEquals(
    (await recusaPorDono(admin(arquivada).cliente, 'nvrs', 'n', 'u1'))?.error,
    'nvr_not_found'
  );
  const ativa = { user_id: 'u1', archived_at: null };
  assertEquals(await recusaPorDono(admin(ativa).cliente, 'cameras', 'c', 'u1'), null);
});

Deno.test('falha de leitura lança: nunca libera', async () => {
  const falha = new Error('banco fora');
  await assertRejects(() =>
    recusaPorDono(admin(null, true, { leitura: falha }).cliente, 'cameras', 'c', 'u')
  );
  await assertRejects(() =>
    recusaPorDono(admin({ user_id: 'x' }, true, { papel: falha }).cliente, 'cameras', 'c', 'u')
  );
});
