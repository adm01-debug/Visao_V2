import { describe, expect, it } from 'vitest';
import {
  countActiveEntries,
  describeRemaining,
  describeShareRejection,
  entrySeverityLabel,
  entryState,
  type SharedEntryRow,
} from '@/lib/collab/collabEntriesView';

const NOW = new Date('2026-12-13T12:00:00.000Z');

const entry = (over: Partial<SharedEntryRow> = {}): SharedEntryRow => ({
  id: 'e1',
  severity: 4,
  reason: 'furto',
  created_at: '2026-12-01T12:00:00.000Z',
  expires_at: '2026-12-20T12:00:00.000Z',
  revoked_at: null,
  ...over,
});

describe('entryState', () => {
  it('entrada sem revogação e dentro da validade é ativa', () => {
    expect(entryState(entry(), NOW)).toBe('active');
  });

  it('revogação vence a validade: quem revogou não quer mais a placa na rede', () => {
    expect(entryState(entry({ revoked_at: '2026-12-10T12:00:00.000Z' }), NOW)).toBe('revoked');
  });

  it('validade vencida não é ativa e não conta para a cota', () => {
    expect(entryState(entry({ expires_at: '2026-12-12T12:00:00.000Z' }), NOW)).toBe('expired');
  });
});

describe('countActiveEntries', () => {
  it('conta só as ativas, ignorando revogadas e expiradas', () => {
    const rows = [
      entry({ id: 'a' }),
      entry({ id: 'b', revoked_at: '2026-12-02T12:00:00.000Z' }),
      entry({ id: 'c', expires_at: '2026-12-01T12:00:00.000Z' }),
    ];
    expect(countActiveEntries(rows, NOW)).toBe(1);
  });
});

describe('describeShareRejection', () => {
  it('traduz cada recusa conhecida do banco', () => {
    expect(describeShareRejection('invalid_plate')).toMatch(/7 caracteres/);
    expect(describeShareRejection('member_not_active')).toMatch(/não está ativa/);
    expect(describeShareRejection('severity_out_of_range')).toMatch(/2 \(baixa\) e 5 \(crítica\)/);
    expect(describeShareRejection('ttl_out_of_range')).toMatch(/1 e 180 dias/);
    expect(describeShareRejection('quota_exceeded')).toMatch(/5\.000/);
  });

  it('recusa desconhecida não vira mensagem vazia nem inventa causa', () => {
    expect(describeShareRejection('algo_novo')).toMatch(/recusado pela rotina/);
    expect(describeShareRejection(null)).toMatch(/recusado pela rotina/);
  });
});

describe('entrySeverityLabel', () => {
  it('rotula de baixa a crítica e mantém nível cru fora da faixa', () => {
    expect(entrySeverityLabel(2)).toBe('Baixa');
    expect(entrySeverityLabel(5)).toBe('Crítica');
    expect(entrySeverityLabel(9)).toBe('Nível 9');
  });
});

describe('describeRemaining', () => {
  it('usa minutos, horas e dias conforme a distância', () => {
    expect(describeRemaining('2026-12-13T12:40:00.000Z', NOW)).toBe('40 min');
    expect(describeRemaining('2026-12-13T18:00:00.000Z', NOW)).toBe('6 h');
    expect(describeRemaining('2026-12-20T12:00:00.000Z', NOW)).toBe('7 dias');
  });

  it('validade no passado diz que expirou em vez de número negativo', () => {
    expect(describeRemaining('2026-12-12T12:00:00.000Z', NOW)).toBe('já expirou');
  });
});
