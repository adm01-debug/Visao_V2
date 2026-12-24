/**
 * Paridade entre a regua TS (`admissionRetention.ts`, declarada como a unica
 * autoridade sobre o expurgo) e o espelho SQL (`public.purge_admission_ledger`,
 * migration 20260728211428).
 *
 * O modulo TS nasceu como especificacao executavel das leis G1-G8 e ficou sem
 * nenhum consumidor nem teste. Este arquivo fecha esse trabalho: le o SQL de
 * verdade e quebra se as duas reguas divergirem.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BATCH_CAP_DEFAULT,
  BATCH_CAP_MAX,
  BATCH_CAP_MIN,
  RETENTION_DAYS_DEFAULT,
  RETENTION_DAYS_MAX,
  RETENTION_DAYS_MIN,
  planAdmissionPurge,
  planIsBalanced,
  readInstant,
  type RetentionPlan,
  type RetentionResult,
} from '../admissionRetention';

const MIGRATION = join(
  process.cwd(),
  'supabase',
  'migrations',
  '20260728211428_cd9d5bf0-be45-40d9-bcae-57b996d27d60.sql'
);

const SQL = readFileSync(MIGRATION, 'utf8');
/** Ultima definicao da funcao no arquivo (o CREATE OR REPLACE posterior vence). */
const SQL_FN = SQL.slice(
  SQL.lastIndexOf('CREATE OR REPLACE FUNCTION public.purge_admission_ledger')
);

const NOW = Date.parse('2026-12-12T00:00:00Z');
const DAY = 86_400_000;
const iso = (offsetDays: number) => new Date(NOW + offsetDays * DAY).toISOString();

function plan(candidates: Parameters<typeof planAdmissionPurge>[0], opts = {}): RetentionPlan {
  const result = planAdmissionPurge(candidates, { now: NOW, ...opts });
  if (!('ok' in result) || result.ok !== true) {
    throw new Error(`esperava plano, veio recusa: ${JSON.stringify(result)}`);
  }
  return result;
}

function refusal(candidates: Parameters<typeof planAdmissionPurge>[0], opts = {}): RetentionResult {
  return planAdmissionPurge(candidates, { now: NOW, ...opts });
}

describe('paridade das constantes com o SQL', () => {
  it('le a definicao vigente da funcao', () => {
    expect(SQL_FN).toContain('p_retention_days integer');
    expect(SQL_FN).toContain('p_batch_cap      integer');
    expect(SQL_FN).toContain('p_now            timestamptz');
    expect(SQL_FN).toContain("'bad_now'");
    expect(SQL_FN).toContain("'bad_retention_days'");
    expect(SQL_FN).toContain("'bad_batch_cap'");
  });

  it('prazos e tetos declarados batem bit a bit', () => {
    expect(SQL_FN).toMatch(
      new RegExp(`p_retention_days\\s+integer\\s+DEFAULT\\s+${RETENTION_DAYS_DEFAULT}`)
    );
    expect(SQL_FN).toContain(`p_retention_days < ${RETENTION_DAYS_MIN}`);
    expect(SQL_FN).toContain(`p_retention_days > ${RETENTION_DAYS_MAX}`);
    expect(SQL_FN).toMatch(new RegExp(`p_batch_cap\\s+integer\\s+DEFAULT\\s+${BATCH_CAP_DEFAULT}`));
    expect(SQL_FN).toContain(`p_batch_cap < ${BATCH_CAP_MIN}`);
    expect(SQL_FN).toContain(`p_batch_cap > ${BATCH_CAP_MAX}`);
  });

  it('G3: empate no corte preserva nos dois lados', () => {
    // TS: `end >= cutoffAt` fica. SQL: apaga so `window_end < v_cutoff`.
    expect(SQL_FN).toContain('window_end < v_cutoff');
    const cutoff = NOW - RETENTION_DAYS_DEFAULT * DAY;
    const p = plan([
      { id: 'a', sourceId: 's', windowStart: iso(-800), windowEnd: new Date(cutoff).toISOString() },
    ]);
    expect(p.decisions[0]!.outcome).toBe('keep');
  });

  it('G2: prazo conta pelo fim da janela, nunca pela insercao', () => {
    const p = plan([{ id: 'a', sourceId: 's', windowStart: iso(-10), windowEnd: iso(-1) }]);
    expect(p.decisions[0]!.outcome).toBe('keep');
  });

  it('G4: janela sem inicio e quarentena nos dois lados', () => {
    // SQL exige `window_start IS NOT NULL` para expurgo e conta essa linha
    // como quarentena; o TS tinha de concordar.
    expect(SQL_FN).toContain('window_start IS NOT NULL');
    const p = plan([{ id: 'a', sourceId: 's', windowEnd: iso(-900) }]);
    expect(p.decisions[0]!.outcome).toBe('quarantine');
    expect(p.decisions[0]!.reason).toBe('unreadable_window');
  });

  it('G4: janela invertida e quarentena nos dois lados', () => {
    expect(SQL_FN).toContain('window_end <= window_start');
    const p = plan([{ id: 'a', sourceId: 's', windowStart: iso(-1), windowEnd: iso(-2) }]);
    expect(p.decisions[0]!.outcome).toBe('quarantine');
  });

  it('G4: origem em branco e quarentena nos dois lados', () => {
    expect(SQL_FN).toContain("btrim(source_id) = ''");
    expect(SQL_FN).toContain("btrim(source_id) <> ''");
    const p = plan([{ id: 'a', sourceId: '   ', windowStart: iso(-900), windowEnd: iso(-800) }]);
    expect(p.decisions[0]!.outcome).toBe('quarantine');
    expect(p.decisions[0]!.reason).toBe('blank_source');
  });

  it('G6/G8: lote corta os mais antigos e desempata por id', () => {
    expect(SQL_FN).toContain('ORDER BY window_end ASC, id ASC');
    expect(SQL_FN).toContain('LIMIT p_batch_cap');
    const p = plan(
      [
        { id: 'c', sourceId: 's', windowStart: iso(-900), windowEnd: iso(-700) },
        { id: 'b', sourceId: 's', windowStart: iso(-900), windowEnd: iso(-600) },
        { id: 'a', sourceId: 's', windowStart: iso(-900), windowEnd: iso(-600) },
      ],
      { batchCap: 2 }
    );
    expect(p.capped).toBe(true);
    expect(p.deferred).toBe(1);
    expect(p.decisions.find((d) => d.id === 'b')!.outcome).toBe('defer');
    expect(p.decisions.map((d) => d.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('regua TS', () => {
  it('G1: sem instante legivel recusa o expurgo inteiro', () => {
    expect(refusal([], { now: Number.NaN })).toEqual({ ok: false, refusal: 'bad_now' });
    expect(refusal([], { now: 'nao-e-data' })).toEqual({ ok: false, refusal: 'bad_now' });
  });

  it('G5: prazo fora da faixa recusa', () => {
    expect(refusal([], { retentionDays: RETENTION_DAYS_MIN - 1 })).toEqual({
      ok: false,
      refusal: 'bad_retention_days',
    });
    expect(refusal([], { retentionDays: RETENTION_DAYS_MAX + 1 })).toEqual({
      ok: false,
      refusal: 'bad_retention_days',
    });
    expect(refusal([], { retentionDays: 365.5 })).toEqual({
      ok: false,
      refusal: 'bad_retention_days',
    });
  });

  it('G6: teto fora da faixa recusa', () => {
    expect(refusal([], { batchCap: 0 })).toEqual({ ok: false, refusal: 'bad_batch_cap' });
    expect(refusal([], { batchCap: BATCH_CAP_MAX + 1 })).toEqual({
      ok: false,
      refusal: 'bad_batch_cap',
    });
  });

  it('G7: contabilidade fecha sempre', () => {
    const p = plan(
      [
        { id: 'a', sourceId: 's', windowStart: iso(-900), windowEnd: iso(-800) },
        { id: 'b', sourceId: 's', windowStart: iso(-10), windowEnd: iso(-1) },
        { id: 'c', sourceId: ' ', windowStart: iso(-900), windowEnd: iso(-800) },
        { id: 'd', sourceId: 's', windowStart: iso(-900), windowEnd: iso(-700) },
      ],
      { batchCap: 1 }
    );
    expect(planIsBalanced(p)).toBe(true);
    expect(p.deleted + p.kept + p.quarantined + p.deferred).toBe(p.examined);
  });

  it('G8: ordem da entrada nao muda o plano', () => {
    const rows = [
      { id: 'a', sourceId: 's', windowStart: iso(-900), windowEnd: iso(-800) },
      { id: 'b', sourceId: 's', windowStart: iso(-10), windowEnd: iso(-1) },
      { id: 'c', sourceId: '', windowStart: iso(-900), windowEnd: iso(-800) },
    ];
    expect(plan([...rows].reverse())).toEqual(plan(rows));
  });

  it('linha sem identidade e ignorada (nao e enderecavel)', () => {
    const p = plan([
      { id: '', sourceId: 's', windowStart: iso(-900), windowEnd: iso(-800) },
      { id: 'b', sourceId: 's', windowStart: iso(-10), windowEnd: iso(-1) },
    ]);
    expect(p.examined).toBe(1);
  });

  it('readInstant aceita Date, number e string ISO; recusa o resto', () => {
    expect(readInstant(new Date(NOW))).toBe(NOW);
    expect(readInstant(NOW)).toBe(NOW);
    expect(readInstant(new Date(NOW).toISOString())).toBe(NOW);
    expect(readInstant('')).toBeNull();
    expect(readInstant(null)).toBeNull();
    expect(readInstant(Number.POSITIVE_INFINITY)).toBeNull();
  });
});
