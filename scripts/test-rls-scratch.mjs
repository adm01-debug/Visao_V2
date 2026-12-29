#!/usr/bin/env node
/**
 * test-rls-scratch — roda as provas de permissao em Postgres descartavel (E099 / N-383).
 *
 * Por que existe: as 9 suites de `tests/rls/` exigem `SUPABASE_DB_URL`, e o job
 * `db-guardrails` pula tudo quando ela nao existe. Na pratica regra de acesso,
 * LGPD e agendamento de camera nunca eram provadas em CI nenhum.
 *
 * O que faz: monta um banco descartavel com TODAS as migrations (mesmo modulo
 * do `check-migrations-from-scratch`), semeia os dois usuarios de teste que as
 * suites esperam e roda cada `tests/rls/*.sql` sob `ON_ERROR_STOP`. Erro de SQL
 * na suite conta como reprovacao; banco derrubado no fim, sempre.
 *
 * Suites que dependem do pgTAP (`plan`, `results_eq`, `is_empty`, `finish`) nao
 * rodam aqui — o Supabase Cloud tem o pgTAP, o Postgres descartavel nao. Ficam
 * na lista de "nao executada" com o motivo impresso, nunca somem em silencio.
 *
 * Uso:
 *   PG_SCRATCH_URL=postgres://postgres@127.0.0.1:5432/postgres npm run test:rls:scratch
 *
 * A conexao segue a mesma ordem dos outros checks (`PG_SCRATCH_URL`,
 * `SUPABASE_DB_URL`, `DATABASE_URL`), sempre recusando *.supabase.co: o ponto e
 * provar sem encostar em producao.
 *   PG_SCRATCH_URL=... npm run test:rls:scratch -- --json
 *
 * Saida: exit 0 quando todas as suites executaveis passam; exit 1 quando alguma
 * reprova; exit 2 quando nao da para medir (sem URL, sem psql, alvo proibido).
 */
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { montarBanco, psql, recusaAlvo, temPsql } from './lib-scratch-db.mjs';

const DIR_SUITES = 'tests/rls';
const asJson = process.argv.includes('--json');

function sair(codigo, dados, texto) {
  if (asJson) console.log(JSON.stringify(dados, null, 2));
  else if (texto) console.log(texto);
  process.exit(codigo);
}

const url =
  process.env.PG_SCRATCH_URL || process.env.SUPABASE_DB_URL || process.env.DATABASE_URL || '';
const recusa = recusaAlvo(url);
if (recusa) sair(2, { erro: recusa }, `test-rls-scratch: ${recusa} — nada foi executado.`);
if (!temPsql())
  sair(2, { erro: 'psql ausente no PATH' }, 'test-rls-scratch: psql ausente no PATH.');

const suites = existsSync(DIR_SUITES)
  ? readdirSync(DIR_SUITES)
      .filter((f) => f.endsWith('.sql'))
      .sort()
  : [];
if (suites.length === 0)
  sair(2, { erro: `nenhuma suite em ${DIR_SUITES}` }, `Sem suites em ${DIR_SUITES}.`);

/** Marcadores de pgTAP: sem a extensao, `plan`/`results_eq` nao existem. */
const PGTAP =
  /\b(?:SELECT\s+plan\(|results_eq\(|is_empty\(|ok\(|is\(|finish\(\)|throws_ok\(|lives_ok\()/i;

/**
 * Suites que dependem do banco de verdade, nao do schema.
 *
 * Medido em 2026-12-29 com todas as 476 migrations aplicadas num postgres:17
 * limpo: as quatro abaixo reprovam por falta de estado que so existe em
 * producao (usuarios com papel real, cameras e agendamentos vivos, grants de
 * tabela que a plataforma aplica por fora). Rodar aqui daria falso alarme, e
 * falso alarme e o que faz o time parar de olhar o gate. O gate que prova
 * contra producao continua sendo o `db:check:dba`, que exige `SUPABASE_DB_URL`.
 */
const EXIGE_PRODUCAO = {
  'camera-schedules-executor.sql':
    'precisa de usuario/cameras reais e do fuso IANA completo da imagem Cloud',
  'capability-grant-console.sql':
    'exige papel admin ja concedido a um usuario real (fora de RLS, o grant_capability recusa)',
  'settings-backup-import.sql':
    'exige GRANT de tabela aplicado pela plataforma Supabase, ausente nas migrations',
  'cron-jobs-commands.sql': 'exige rotinas com EXECUTE de producao; o schema do repo nao concede',
};

/**
 * Os usuarios que as suites assumem existir. As suítes gravam os mesmos ids em
 * `user_roles`, que tem chave estrangeira para `auth.users` — sem estas linhas
 * a suite morre com "não autenticado"/violacao de FK antes de provar nada.
 */
const USUARIOS = [
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000002',
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
];

const semeadura = `
insert into auth.users (id, email) values
${USUARIOS.map((id, i) => `  ('${id}', 'user${i + 1}@teste.local')`).join(',\n')}
on conflict (id) do nothing;
`;

let banco;
try {
  banco = montarBanco(url, 'visao_rls');
} catch (e) {
  sair(2, { erro: String(e.message || e) }, `test-rls-scratch: ${String(e.message || e)}`);
}

const executadas = [];
const naoExecutadas = [];
try {
  const { falhas, limitacoes } = banco.aplicar();
  if (falhas.length) {
    sair(
      2,
      { erro: 'migrations com erro do repo', falhas: falhas.slice(0, 5) },
      `test-rls-scratch: ${falhas.length} migration(s) com erro do repo — o banco nao representa producao.`
    );
  }

  const tmp = mkdtempSync(join(tmpdir(), 'rls-seed-'));
  const arqSeed = join(tmp, 'seed.sql');
  writeFileSync(arqSeed, semeadura);
  const seed = psql(banco.alvo, ['-f', arqSeed]);
  if (!seed.ok) {
    sair(2, { erro: `semeadura falhou — ${seed.erro}` }, `Semeadura falhou: ${seed.erro}`);
  }

  for (const nome of suites) {
    const caminho = join(DIR_SUITES, nome);
    if (PGTAP.test(readFileSync(caminho, 'utf8'))) {
      naoExecutadas.push({ suite: nome, motivo: 'usa pgTAP (plan/results_eq), indisponivel aqui' });
      continue;
    }
    if (EXIGE_PRODUCAO[nome]) {
      naoExecutadas.push({ suite: nome, motivo: EXIGE_PRODUCAO[nome] });
      continue;
    }
    const r = psql(banco.alvo, ['-f', caminho]);
    executadas.push({ suite: nome, ok: r.ok, erro: r.ok ? null : r.erro });
  }

  const reprovadas = executadas.filter((s) => !s.ok);
  const relatorio = {
    suites: suites.length,
    executadas: executadas.length,
    passaram: executadas.length - reprovadas.length,
    reprovadas,
    naoExecutadas,
    limitacoesDeAmbiente: limitacoes.length,
  };

  if (asJson) {
    console.log(JSON.stringify(relatorio, null, 2));
  } else {
    const bar = '-'.repeat(64);
    console.log(bar);
    console.log(
      ` PROVAS DE PERMISSAO \u00b7 ${relatorio.passaram}/${relatorio.executadas} passaram \u00b7 ${relatorio.naoExecutadas.length} nao executada(s)`
    );
    console.log(bar);
    for (const s of executadas)
      console.log(` ${s.ok ? 'OK  ' : 'FALHA'} ${s.suite}${s.erro ? ` — ${s.erro}` : ''}`);
    for (const s of naoExecutadas) console.log(` PULADA ${s.suite} — ${s.motivo}`);
    console.log(bar);
  }

  process.exitCode = reprovadas.length ? 1 : 0;
} finally {
  banco.derrubar();
}
