import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';

import {
  DIR_MIGRATIONS,
  comparar,
  edgesQueExigemSegredo,
  migracaoVigente,
  nomesNaMigration,
  semComentarios,
} from './check-cron-secret-parity.mjs';

const LISTA_CURTA = `
BEGIN;
CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
 RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public'
AS $function$
  SELECT case
    when _function = 'storage-tiering-orchestrator' then '{"x-orchestrator":"1"}'::jsonb
    when _function in ('csp-anomaly-notify', 'webhook-events-dispatch', 'push-notify', 'storage-purge') then coalesce(
      (select jsonb_build_object('x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{}'::jsonb
    )
    else '{}'::jsonb
  end
$function$;
COMMIT;
`;

test('nomesNaMigration le as duas formas (_function = e _function in) e ignora prosa', () => {
  const sql = `-- cita 'glacier-stuck-monitor' em comentario e nao conta\n${LISTA_CURTA}`;
  assert.deepEqual(nomesNaMigration(sql), [
    'csp-anomaly-notify',
    'push-notify',
    'storage-purge',
    'storage-tiering-orchestrator',
    'webhook-events-dispatch',
  ]);
  assert.ok(!semComentarios(sql).includes('glacier-stuck-monitor'));
});

test('nomesNaMigration devolve vazio quando o corpo nao entrega x-cron-secret', () => {
  const sql = LISTA_CURTA.replace('x-cron-secret', 'outro-header');
  assert.deepEqual(nomesNaMigration(sql), []);
});

test('migracaoVigente ignora migration que apenas usa a funcao (regressao 2026-12-12)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cron-parity-'));
  const usa = `BEGIN;
SELECT public.edge_function_cron_extra_headers('webhook-events-dispatch');
COMMIT;
`;
  const define = LISTA_CURTA;
  writeFileSync(join(dir, '20261201000000_agenda.sql'), usa);
  writeFileSync(join(dir, '20261202000000_lista.sql'), define);
  // A ultima por nome apenas cita a funcao; a vigente continua sendo a que a define.
  writeFileSync(join(dir, '20261203000000_ajuste.sql'), usa);
  assert.equal(migracaoVigente(dir), '20261202000000_lista.sql');
});

test('a lista curta de 2026-12-09 reprova nas edges protegidas (regressao real)', () => {
  const exigidas = edgesQueExigemSegredo();
  const { faltando } = comparar(exigidas, nomesNaMigration(LISTA_CURTA));
  // As edges que ficaram sem header no banco de producao em 2026-12-10. O
  // orquestrador continua coberto pelo primeiro ramo (`x-orchestrator` +
  // segredo), entao nao entra aqui.
  for (const nome of [
    'connectivity-resolution-alert',
    'cron-watchdog',
    'cron-watchdog-escalate',
    'glacier-stuck-monitor',
    'maintenance-alerts-dispatch',
    'monitoring-center-dispatch',
    'preview-telemetry-alert',
    'stream-health-probe',
    'vault-coverage-watchdog',
    'watchdog-ack-sla-alert',
  ]) {
    assert.ok(faltando.includes(nome), `${nome} deveria faltar na lista curta`);
  }
});

test('repo real: migration vigente cobre todas as edges que exigem o segredo', () => {
  const vigente = migracaoVigente();
  assert.ok(vigente, 'nenhuma migration define edge_function_cron_extra_headers');
  const exigidas = edgesQueExigemSegredo();
  assert.ok(exigidas.includes('stream-health-probe'), 'grep das edges perdeu stream-health-probe');
  assert.ok(exigidas.includes('webhook-retry'), 'grep das edges perdeu webhook-retry');
  const sql = readFileSync(join(DIR_MIGRATIONS, vigente), 'utf8');
  const { faltando } = comparar(exigidas, nomesNaMigration(sql));
  assert.deepEqual(faltando, [], `edges sem header na migration vigente: ${faltando.join(', ')}`);
});
