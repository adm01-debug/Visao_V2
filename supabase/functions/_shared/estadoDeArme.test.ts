import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { acaoSujeitaAoArme, cameraDesarmada } from './estadoDeArme.ts';

function cliente(state: string | null, erro: string | null = null) {
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () =>
            Promise.resolve({
              data: state === null ? null : { state },
              error: erro ? { message: erro } : null,
            }),
        }),
      }),
    }),
  };
}

Deno.test('sem linha da câmera vale armada', async () => {
  assertEquals(await cameraDesarmada(cliente(null), 'cam-1'), false);
});

Deno.test('state armed vale armada', async () => {
  assertEquals(await cameraDesarmada(cliente('armed'), 'cam-1'), false);
});

Deno.test('state scheduled vale armada', async () => {
  assertEquals(await cameraDesarmada(cliente('scheduled'), 'cam-1'), false);
});

Deno.test('state disarmed vale desarmada', async () => {
  assertEquals(await cameraDesarmada(cliente('disarmed'), 'cam-1'), true);
});

Deno.test('falha de leitura assume armada', async () => {
  assertEquals(await cameraDesarmada(cliente(null, 'boom'), 'cam-1'), false);
});

Deno.test('alerta sem câmera não é tratado como desarmado', async () => {
  assertEquals(await cameraDesarmada(cliente('disarmed'), null), false);
});

Deno.test('só notify e record respeitam o arme', () => {
  assertEquals(acaoSujeitaAoArme('notify'), true);
  assertEquals(acaoSujeitaAoArme('record'), true);
  assertEquals(acaoSujeitaAoArme('lockdown'), false);
  assertEquals(acaoSujeitaAoArme('alert'), false);
});
