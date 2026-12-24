#!/usr/bin/env node
/**
 * N-182 — Gate das chaves de integrador da API REST v1.
 *
 * O risco que este gate cobre: a emissão existir, a chave funcionar, e o hash
 * vazar para o navegador (o projeto concede `arwdDxtm` a `authenticated` em
 * toda tabela nova de `public`, e um GRANT por coluna sem `REVOKE` antes não
 * esconde nada).
 *
 * Falha (exit 1) quando:
 *  - falta a tabela `api_keys` ou as RPCs `criar_api_key`/`revogar_api_key`/
 *    `validar_api_key`;
 *  - RLS desligado, sem policy de SELECT nem de DELETE para o dono;
 *  - `authenticated` consegue ler `key_hash` (ou tem INSERT/UPDATE direto);
 *  - `anon` ou `authenticated` executam `validar_api_key`;
 *  - alguma função `SECURITY DEFINER` está sem `search_path`;
 *  - `public-api` voltou a exigir JWT no gateway (a chave seria recusada antes
 *    da função rodar) ou `_shared/apiKeys.ts` sumiu.
 *
 * Uso: `npm run db:check:api-keys`
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const conn = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;

function query(sql) {
  const args = [...(conn ? [conn] : []), '-tA', '-F', '\u0001', '-X', '-q', '-c', sql];
  const out = execFileSync('psql', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return out
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split('\u0001'));
}

const errors = [];
const warnings = [];

// 1) Objetos existem.
const [tabela] = query(`SELECT to_regclass('public.api_keys') IS NOT NULL`);
if (tabela?.[0] !== 't') errors.push('tabela public.api_keys nao existe');

for (const assinatura of [
  'public.criar_api_key(text,timestamp with time zone)',
  'public.revogar_api_key(uuid)',
  'public.validar_api_key(text)',
]) {
  const [r] = query(`SELECT to_regprocedure('${assinatura}') IS NOT NULL`);
  if (r?.[0] !== 't') errors.push(`funcao ${assinatura} nao existe`);
}

// 2) RLS + policies do dono.
if (tabela?.[0] === 't') {
  const [rls] = query(
    `SELECT relrowsecurity FROM pg_class WHERE oid = 'public.api_keys'::regclass`
  );
  if (rls?.[0] !== 't') errors.push('RLS desligado em public.api_keys');

  const policies = query(
    `SELECT cmd FROM pg_policies WHERE schemaname='public' AND tablename='api_keys'`
  );
  const cmds = new Set(policies.map((p) => p[0]));
  for (const cmd of ['SELECT', 'DELETE']) {
    if (!cmds.has(cmd)) errors.push(`policy de ${cmd} ausente em api_keys`);
  }

  // 3) O hash nunca sai pela sessao do usuario.
  const linhasAcl = query(`
    SELECT has_column_privilege('authenticated','public.api_keys','key_hash','SELECT'),
           has_column_privilege('authenticated','public.api_keys','name','SELECT'),
           has_table_privilege('authenticated','public.api_keys','INSERT'),
           has_table_privilege('authenticated','public.api_keys','UPDATE')
  `);
  const acl = linhasAcl[0] ?? [];
  if (acl?.[0] === 't') errors.push('authenticated consegue LER key_hash');
  if (acl?.[1] !== 't') errors.push('authenticated nao consegue ler as colunas publicas');
  if (acl?.[2] === 't')
    errors.push('authenticated tem INSERT direto em api_keys (deveria usar criar_api_key)');
  if (acl?.[3] === 't') errors.push('authenticated tem UPDATE direto em api_keys');

  // 4) A porta do servidor e so do service_role.
  for (const papel of ['anon', 'authenticated']) {
    const [r] = query(
      `SELECT has_function_privilege('${papel}','public.validar_api_key(text)','EXECUTE')`
    );
    if (r?.[0] === 't') errors.push(`${papel} executa validar_api_key`);
  }
  for (const papel of ['authenticated']) {
    const [r] = query(
      `SELECT has_function_privilege('${papel}','public.criar_api_key(text,timestamp with time zone)','EXECUTE')`
    );
    if (r?.[0] !== 't') errors.push(`${papel} nao consegue criar chave`);
  }

  // 5) search_path fixo nas funcoes security definer deste assunto.
  const semPath = query(`
    SELECT p.proname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('criar_api_key','revogar_api_key','validar_api_key','api_key_selftest')
      AND p.prosecdef
      AND (p.proconfig IS NULL OR NOT EXISTS (
        SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%'
      ))
  `);
  for (const [nome] of semPath) errors.push(`${nome} e SECURITY DEFINER sem search_path`);

  const chaves = query(
    `SELECT count(*) FROM public.api_keys WHERE revoked_at IS NULL AND (expires_at IS NULL OR expires_at > now())`
  );
  console.log(`chaves ativas: ${chaves?.[0]?.[0] ?? '?'}`);
}

// 6) Edge: o gateway nao pode recusar a chave antes da funcao rodar.
const config = existsSync('supabase/config.toml')
  ? readFileSync('supabase/config.toml', 'utf8')
  : '';
const bloco = config.split('[functions.public-api]')[1];
if (!bloco) {
  warnings.push(
    '[functions.public-api] ausente em supabase/config.toml (verify_jwt default = true)'
  );
} else if (!/verify_jwt\s*=\s*false/.test(bloco.split('[functions.')[0])) {
  errors.push('public-api com verify_jwt=true: a API Key seria recusada pelo gateway');
}

for (const arquivo of [
  'supabase/functions/_shared/apiKeys.ts',
  'supabase/functions/api-keys/index.ts',
  'src/components/api-keys/ApiKeysPanel.tsx',
]) {
  if (!existsSync(arquivo)) errors.push(`${arquivo} ausente`);
}

if (warnings.length) {
  console.warn('AVISOS:');
  for (const w of warnings) console.warn(` - ${w}`);
}
if (errors.length) {
  console.error('FALHAS:');
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}
console.log('api-keys: OK');
