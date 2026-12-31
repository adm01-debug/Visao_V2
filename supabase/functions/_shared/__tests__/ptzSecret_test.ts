import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { ptzOnvifDiscoverSchema } from '../equipmentSchemas.ts';
import { isEnvelopedSecret, resolvePtzPassword } from '../ptzSecret.ts';

// Mesmo formato que `set_ptz_password` grava: base64 do Postgres, com quebra a cada 76 caracteres.
const linha = 'A'.repeat(76);
const CIFRADA = `${linha}\n${linha}\nAA==:${linha}\n${'B'.repeat(40)}`;
const CAMERA = 'a1b2c3d4-0000-4000-8000-000000000000';

Deno.test('senha cifrada com quebra de linha do Postgres é reconhecida', () => {
  assertEquals(isEnvelopedSecret(CIFRADA), true);
  assertEquals(isEnvelopedSecret('senha em claro'), false);
  assertEquals(isEnvelopedSecret(null), false);
});

Deno.test('senha cifrada é aberta pelo banco; em claro é recusada', async () => {
  Deno.env.set('CAMERA_VAULT_KEK_V1', 'chave-de-teste-0123456789');
  const chamadas: string[] = [];
  const admin = {
    rpc: (fn: string) => {
      chamadas.push(fn);
      return Promise.resolve({ data: 'aberta', error: null });
    },
  };
  assertEquals(await resolvePtzPassword(admin, CAMERA, CIFRADA), 'aberta');
  assertEquals(chamadas, ['get_ptz_password']);
  await assertRejects(() => resolvePtzPassword(admin, CAMERA, 'em-claro'), Error, 'plaintext');
});

Deno.test('ptz-onvif-discover aceita a senha cifrada que a tela envia', () => {
  const r = ptzOnvifDiscoverSchema.safeParse({
    camera_id: CAMERA,
    endpoint: 'camera.exemplo.com',
    username: 'admin',
    password: CIFRADA,
  });
  assertEquals(r.success, true);
});
