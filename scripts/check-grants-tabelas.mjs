#!/usr/bin/env node
/**
 * Guardrail dos privilegios de tabela que a RLS nao cobre
 * (`tests/rls/grants-tabelas.sql`).
 *
 * TRUNCATE, TRIGGER, REFERENCES e MAINTAIN nao passam por policy de linha:
 * `anon` e `authenticated` nunca deveriam ter. A suite roda dentro de uma
 * transacao que termina em ROLLBACK e dispara EXCEPTION quando encontra o
 * privilegio em alguma tabela de `public` ou no DEFAULT PRIVILEGES do dono
 * `postgres`.
 *
 * Conexão: `SUPABASE_DB_URL` / `DATABASE_URL`, com fallback para as variáveis PG*.
 * Uso: `npm run db:check:grants-tabelas`
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SUITE = resolve(__dirname, '..', 'tests', 'rls', 'grants-tabelas.sql');

if (!existsSync(SUITE)) {
  console.error(`❌ Suíte não encontrada: ${SUITE}`);
  process.exit(2);
}

const conn = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;
const args = [...(conn ? [conn] : []), '-v', 'ON_ERROR_STOP=1', '-X', '-q', '-f', SUITE];

try {
  const out = execFileSync('psql', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  if (out.trim()) console.log(out.trim());
  console.log(
    '✅ Nenhuma tabela de public expoe TRUNCATE/TRIGGER/REFERENCES/MAINTAIN para anon ou authenticated.'
  );
} catch (err) {
  const stderr = err && typeof err === 'object' && 'stderr' in err ? String(err.stderr ?? '') : '';
  const stdout = err && typeof err === 'object' && 'stdout' in err ? String(err.stdout ?? '') : '';
  console.error('❌ Guardrail de grants de tabela reprovado:');
  if (stdout.trim()) console.error(stdout.trim());
  if (stderr.trim()) console.error(stderr.trim());
  else console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
