import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { corpoSemTransacao, montar } from './montar-migration.mjs';

const ARQ = '20270101000000_exemplo.sql';
const SQL = `-- exemplo
BEGIN;
CREATE TABLE public.exemplo (id int);
CREATE FUNCTION public.f() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  NULL;
END;
$$;
COMMIT;

-- ROLLBACK: DROP TABLE public.exemplo;
`;
const sha = (s) => createHash('sha256').update(s).digest('hex');

test('aplicar: uma transação só, com o registro junto', () => {
  const q = montar('aplicar', ARQ, SQL, sha(SQL));
  assert.equal(q.match(/^BEGIN;$/gm).length, 2); // a de fora e a do texto guardado no registro
  assert.ok(q.trimEnd().endsWith('COMMIT;'));
  assert.ok(q.indexOf('CREATE TABLE') < q.indexOf('INSERT INTO supabase_migrations'));
  assert.ok(q.includes(SQL)); // o registro guarda o arquivo inteiro
});

test('simular: termina em ROLLBACK', () => {
  assert.ok(montar('simular', ARQ, SQL, sha(SQL)).trimEnd().endsWith('ROLLBACK;'));
});

test('conferir: compara o conteúdo guardado, sem escrever', () => {
  const q = montar('conferir', ARQ, SQL, sha(SQL));
  assert.ok(q.includes(sha(SQL)));
  assert.ok(!/INSERT|UPDATE|DELETE|CREATE/.test(q));
});

test('recusa sha diferente, sha curto, nome fora do padrão e modo desconhecido', () => {
  assert.throws(() => montar('aplicar', ARQ, SQL, sha('outro')), /não confere/);
  assert.throws(() => montar('aplicar', ARQ, SQL, sha(SQL).slice(0, 12)), /64 caracteres/);
  assert.throws(() => montar('aplicar', `../${ARQ}`, SQL, sha(SQL)), /nome de arquivo/);
  assert.throws(() => montar('apagar', ARQ, SQL, sha(SQL)), /modo desconhecido/);
});

test('recusa arquivo que controla a transação de outro jeito', () => {
  assert.throws(() => corpoSemTransacao('CREATE TABLE a (id int);'), /um BEGIN/);
  assert.throws(() => corpoSemTransacao('DROP TABLE a;\nBEGIN;\nCOMMIT;\n'), /fora do par/);
  assert.throws(() => corpoSemTransacao('BEGIN;\nROLLBACK;\nCOMMIT;\n'), /outro controle/);
  assert.throws(() => corpoSemTransacao('BEGIN;\n\\! ls\nCOMMIT;\n'), /psql/);
});

test('aceita fim em COMMIT;, commit; ou comentário na última linha', () => {
  const baixo = SQL.replace('BEGIN;', 'begin;').replace('COMMIT;', 'commit;');
  assert.equal(corpoSemTransacao(baixo), corpoSemTransacao(SQL));
  assert.ok(montar('aplicar', ARQ, baixo, sha(baixo)).trimEnd().endsWith('COMMIT;'));
  const comentarioNoFim = SQL.replace('COMMIT;\n', 'COMMIT; -- fim\n');
  assert.ok(montar('aplicar', ARQ, comentarioNoFim, sha(comentarioNoFim)).includes('-- fim'));
});