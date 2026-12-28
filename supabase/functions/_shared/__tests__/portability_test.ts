import { assert, assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { DADOS_DA_PESSOA } from '../portability.ts';

Deno.test('a cópia dos dados só leva o que é da própria pessoa', () => {
  assertEquals(DADOS_DA_PESSOA.map((t) => t.tabela).sort(), [
    'collab_notification_silences',
    'notification_configs',
    'organization_members',
    'panic_events',
    'productivity_metric_preferences',
    'profiles',
    'user_capability_grants',
    'user_roles',
  ]);
});

Deno.test('nenhuma coluna de outra pessoa, de câmera ou de credencial', () => {
  const proibida =
    /\*|face|encod|embedding|biometr|photo|image|plate|camera|nvr|stream|url|host|ip$|hash|secret|token|key|password|recipient|_by$|person_id|notes/i;
  for (const t of DADOS_DA_PESSOA) {
    assert(t.colunas.length > 0, t.tabela);
    for (const c of t.colunas) assert(!proibida.test(c), `${t.tabela}.${c}`);
  }
});
