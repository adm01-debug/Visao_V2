#!/usr/bin/env node
/**
 * Gate de CI — N-055: a configuracao do Telegram mora no servidor.
 *
 * Antes, `useTelegramConfig` gravava token e chat id so em localStorage: trocava
 * de maquina e o alerta parava. Este gate prova que o servidor aceita guardar,
 * devolve o chat id, decifra o token apenas para `service_role` e que o front
 * realmente chama a edge nova.
 */

import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const failures = [];
const query = (sql) => execFileSync('psql', ['-tA', '-c', sql], { encoding: 'utf8' }).trim();
const psqlScript = (sql) => {
  const r = spawnSync('psql', ['-tA', '-v', 'ON_ERROR_STOP=1', '-f', '-'], {
    input: sql,
    encoding: 'utf8',
  });
  return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}`.trim() };
};
const check = (label, condition, detail) => {
  if (!condition) failures.push(`${label}: ${detail}`);
};

// --- Front realmente usa o servidor ------------------------------------------
const hook = readFileSync(
  new URL('../src/components/telegram/useTelegramConfig.ts', import.meta.url),
  'utf8'
);
check(
  'FRONT',
  /invoke\(\s*['"]telegram-config['"]/.test(hook),
  'useTelegramConfig.ts nao chama a edge telegram-config'
);
check(
  'FRONT',
  /notification_configs/.test(hook),
  'useTelegramConfig.ts nao le notification_configs'
);
const edge = readFileSync(
  new URL('../supabase/functions/telegram-config/index.ts', import.meta.url),
  'utf8'
);
check(
  'EDGE',
  edge.includes('auth.getUser'),
  'a edge telegram-config nao autoriza pelo JWT do dono'
);

// --- Tabela ------------------------------------------------------------------
const rlsOn = query(`
  SELECT c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE n.nspname='public' AND c.relname='telegram_user_settings'`);
check('TABELA', rlsOn === 't', 'telegram_user_settings ausente ou sem RLS');

const policies = query(`
  SELECT count(*) FROM pg_policies
   WHERE schemaname='public' AND tablename='telegram_user_settings'`);
check('TABELA', Number(policies) >= 4, `apenas ${policies} policies em telegram_user_settings`);

// --- Funcoes e ACL -----------------------------------------------------------
const funcs = [
  'public.guardar_telegram_token(uuid,text,text)',
  'public.guardar_telegram_chat(uuid,text)',
  'public.telegram_chat_id_do_usuario(uuid)',
  'public.telegram_credential_para_envio(uuid)',
  'public.telegram_config_selftest()',
];
for (const fn of funcs) {
  const existe = query(`SELECT to_regprocedure('${fn}') IS NOT NULL`);
  check('FUNCAO', existe === 't', `${fn} nao existe`);
}

for (const role of ['anon', 'authenticated', 'service_role']) {
  for (const fn of funcs) {
    if (query(`SELECT to_regprocedure('${fn}') IS NOT NULL`) !== 't') continue;
    const pode = query(`SELECT has_function_privilege('${role}','${fn}','EXECUTE')`);
    check(
      'ACL',
      pode === (role === 'service_role' ? 't' : 'f'),
      `${role} tem EXECUTE=${pode} em ${fn}`
    );
  }
}

// --- Selftest real, em transacao revertida -----------------------------------
const st = psqlScript(`
BEGIN;
SELECT count(*) FILTER (WHERE NOT ok) AS falhas, count(*) AS total
  FROM public.telegram_config_selftest();
ROLLBACK;
`);
check('SELFTEST', st.ok, `selftest abortou: ${st.out.slice(-400)}`);
if (st.ok) {
  const linha = st.out.split('\n').find((l) => l.includes('|')) ?? '';
  const [falhas, total] = linha.split('|').map((v) => Number(v.trim()));
  check('SELFTEST', total === 14, `selftest rodou ${total} assercoes, esperado 14`);
  check('SELFTEST', falhas === 0, `${falhas} assercoes do selftest falharam`);
}

if (failures.length) {
  console.error(`\n[check-telegram-config] ${failures.length} falha(s):`);
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}
console.log('[check-telegram-config] OK — servidor, ACL e selftest (14/14) conferidos.');
