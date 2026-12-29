import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { assertChamadaInterna, semSegredoConfigurado } from '../cronGuard.ts';

const cors = { 'Access-Control-Allow-Origin': '*' };
const comSegredo = (valor: string) =>
  new Request('https://x/', { headers: { 'x-cron-secret': valor } });

function comEnv(vars: Record<string, string | undefined>, corpo: () => void | Promise<void>) {
  const antes: Record<string, string | undefined> = {};
  for (const k of Object.keys(vars)) {
    antes[k] = Deno.env.get(k);
    if (vars[k] === undefined) Deno.env.delete(k);
    else Deno.env.set(k, vars[k]!);
  }
  const restaurar = () => {
    for (const [k, v] of Object.entries(antes)) {
      if (v === undefined) Deno.env.delete(k);
      else Deno.env.set(k, v);
    }
  };
  return Promise.resolve(corpo()).finally(restaurar);
}

Deno.test('segredo ausente responde 503, nao 401', async () => {
  await comEnv({ RETENTION_SECRET: undefined, SUPABASE_SERVICE_ROLE_KEY: undefined }, () => {
    const r = assertChamadaInterna(comSegredo('qualquer'), cors);
    assertEquals(r?.status, 503);
  });
});

Deno.test('segredo errado responde 401', async () => {
  await comEnv({ RETENTION_SECRET: 'certo', SUPABASE_SERVICE_ROLE_KEY: 'svc' }, () => {
    const r = assertChamadaInterna(comSegredo('errado'), cors);
    assertEquals(r?.status, 401);
  });
});

Deno.test('segredo certo passa', async () => {
  await comEnv({ RETENTION_SECRET: 'certo', SUPABASE_SERVICE_ROLE_KEY: 'svc' }, () => {
    assertEquals(assertChamadaInterna(comSegredo('certo'), cors), null);
  });
});

Deno.test('chamada de outra edge com service_role passa', async () => {
  await comEnv({ RETENTION_SECRET: 'certo', SUPABASE_SERVICE_ROLE_KEY: 'svc' }, () => {
    const req = new Request('https://x/', { headers: { apikey: 'svc' } });
    assertEquals(assertChamadaInterna(req, cors), null);
  });
});

Deno.test('503 traz o motivo para o log', async () => {
  const corpo = await semSegredoConfigurado(cors).json();
  assertEquals(corpo.error, 'secret_nao_configurado');
});
