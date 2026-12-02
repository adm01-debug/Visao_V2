/**
 * A política de senha não tinha teste nenhum, embora decidisse quem entra no
 * sistema. Estes casos fixam o que vale hoje e travam as três regressões que
 * existiam: `ResetPasswordPage` aceitando 6 caracteres, o regex de
 * `constants/validation.ts` recusando senha forte com `-`/`#`/espaço, e a
 * ausência de bloqueio de senha vazada fora do cadastro.
 */
import { describe, it, expect } from 'vitest';
import { getPasswordStrength, avaliarSenhaAceitavel, SENHA_MINIMA } from '@/lib/passwordPolicy';

describe('SENHA_MINIMA', () => {
  it('é 8, o valor que a doc de autenticação promete', () => {
    expect(SENHA_MINIMA).toBe(8);
  });
});

describe('getPasswordStrength', () => {
  it('senha vazia não opina nem bloqueia (campo ainda não preenchido)', () => {
    const r = getPasswordStrength('');
    expect(r.isBlocked).toBe(false);
    expect(r.label).toBe('');
  });

  it('bloqueia senha de 6 caracteres — o furo da tela de troca de senha', () => {
    const r = getPasswordStrength('Ab1!cd');
    expect(r.isBlocked).toBe(true);
    expect(r.blockReason).toContain('8');
  });

  it('bloqueia senha da lista de vazadas, mesmo com 8+ caracteres', () => {
    expect(getPasswordStrength('p@ssw0rd').isBlocked).toBe(true);
    expect(getPasswordStrength('P@ssw0rd').isBlocked).toBe(true); // case-insensitive
    expect(getPasswordStrength('senha123').isBlocked).toBe(true);
  });

  it('bloqueia caractere repetido', () => {
    expect(getPasswordStrength('aaaaaaaa').isBlocked).toBe(true);
  });

  it('bloqueia sequência simples curta', () => {
    expect(getPasswordStrength('123456').isBlocked).toBe(true);
    expect(getPasswordStrength('abcdef').isBlocked).toBe(true);
  });

  it('bloqueia quem atende só 2 dos 5 requisitos', () => {
    const r = getPasswordStrength('umasenhaqualquer');
    expect(r.isBlocked).toBe(true);
    expect(r.blockReason).toContain('3 requisitos');
  });

  it('aceita 3 dos 5 requisitos como razoável', () => {
    const r = getPasswordStrength('MinhaSenha9');
    expect(r.isBlocked).toBe(false);
    expect(r.level).toBeGreaterThanOrEqual(2);
  });

  it('aceita senha forte com caractere especial fora da whitelist antiga', () => {
    // O regex removido de `constants/validation.ts` só aceitava
    // [a-zA-Z\d@$!%*?&], então estas três eram recusadas sem motivo.
    for (const senha of ['Minha-Senha9', 'Minha#Senha9', 'Minha Senha9']) {
      expect(avaliarSenhaAceitavel(senha)).toBe(true);
    }
  });

  it('senha forte com as 5 classes é nível máximo', () => {
    const r = getPasswordStrength('Tr0vao!Verde');
    expect(r.isBlocked).toBe(false);
    expect(r.level).toBe(4);
    expect(r.requirements.every((q) => q.met)).toBe(true);
  });

  it('a lista de requisitos sai sempre com os 5 itens, até em senha vazia', () => {
    expect(getPasswordStrength('').requirements).toHaveLength(5);
    expect(getPasswordStrength('x').requirements).toHaveLength(5);
  });
});

describe('avaliarSenhaAceitavel', () => {
  it('recusa senha vazia (diferente do medidor, que fica neutro)', () => {
    expect(avaliarSenhaAceitavel('')).toBe(false);
  });

  it('recusa o que o medidor bloqueia e aceita o que ele libera', () => {
    expect(avaliarSenhaAceitavel('123456')).toBe(false);
    expect(avaliarSenhaAceitavel('Tr0vao!Verde')).toBe(true);
  });
});
