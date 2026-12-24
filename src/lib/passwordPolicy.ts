/**
 * Política de senha do VISÃO — fonte única.
 *
 * Estava embutida em `src/components/ui/PasswordStrength.tsx`, um componente,
 * e por isso não era testável nem reutilizável: `ResetPasswordPage.tsx` tinha
 * a sua própria regra (`password.length < 6`) e `src/constants/validation.ts`
 * tinha uma terceira, com um regex que só aceitava `[a-zA-Z\d@$!%*?&]` — ou
 * seja, recusava senha forte que usasse `-`, `#` ou espaço. Agora é uma só.
 *
 * Regra em vigor: mínimo 8 caracteres, pelo menos 3 dos 5 requisitos, e nunca
 * uma senha da lista de vazadas, só repetição ou sequência curta.
 */

/** Mínimo de caracteres exigido em cadastro e troca de senha. */
export const SENHA_MINIMA = 8;

// Common leaked/weak passwords (top entries from HIBP)
const COMMON_PASSWORDS = new Set([
  '123456',
  'password',
  '12345678',
  'qwerty',
  '123456789',
  '12345',
  '1234',
  '111111',
  '1234567',
  'dragon',
  '123123',
  'baseball',
  'abc123',
  'football',
  'monkey',
  'letmein',
  'shadow',
  'master',
  '666666',
  'qwerty123',
  'mustang',
  'michael',
  '654321',
  'superman',
  '1qaz2wsx',
  '7777777',
  '121212',
  '000000',
  'qazwsx',
  '123qwe',
  'killer',
  'trustno1',
  'jordan',
  'jennifer',
  'hunter',
  'buster',
  'soccer',
  'harley',
  'batman',
  'andrew',
  'tigger',
  'sunshine',
  'iloveyou',
  '2000',
  'charlie',
  'robert',
  'thomas',
  'hockey',
  'ranger',
  'daniel',
  'starwars',
  'klaster',
  '112233',
  'george',
  'computer',
  'michelle',
  'jessica',
  'pepper',
  '1111',
  'zxcvbn',
  '555555',
  '11111111',
  '131313',
  'freedom',
  '777777',
  'pass',
  'maggie',
  '159753',
  'aaaaaa',
  'ginger',
  'princess',
  'joshua',
  'cheese',
  'amanda',
  'summer',
  'love',
  'ashley',
  'nicole',
  'chelsea',
  'biteme',
  'matthew',
  'access',
  'yankees',
  '987654321',
  'dallas',
  'austin',
  'thunder',
  'taylor',
  'matrix',
  'senha',
  'senha123',
  'admin',
  'admin123',
  'root',
  'toor',
  'welcome',
  'welcome1',
  'p@ssw0rd',
  'passw0rd',
]);

export interface PasswordStrengthResult {
  level: number;
  label: string;
  isBlocked: boolean;
  blockReason?: string;
  requirements: { met: boolean; label: string }[];
}

export const getPasswordStrength = (pw: string): PasswordStrengthResult => {
  const requirements = [
    { met: pw.length >= SENHA_MINIMA, label: `Mínimo ${SENHA_MINIMA} caracteres` },
    { met: /[A-Z]/.test(pw), label: 'Uma letra maiúscula' },
    { met: /[a-z]/.test(pw), label: 'Uma letra minúscula' },
    { met: /[0-9]/.test(pw), label: 'Um número' },
    { met: /[^A-Za-z0-9]/.test(pw), label: 'Um caractere especial (!@#$...)' },
  ];

  if (!pw) return { level: 0, label: '', isBlocked: false, requirements };

  // Check common passwords
  if (COMMON_PASSWORDS.has(pw.toLowerCase())) {
    return {
      level: 0,
      label: 'Senha vazada',
      isBlocked: true,
      blockReason: 'Esta senha aparece em listas de senhas vazadas e não pode ser usada.',
      requirements,
    };
  }

  // Check sequential/repeated patterns
  if (/^(.)\1+$/.test(pw)) {
    return {
      level: 0,
      label: 'Muito fraca',
      isBlocked: true,
      blockReason: 'Não use caracteres repetidos.',
      requirements,
    };
  }

  if (/^(012|123|234|345|456|567|678|789|abc|bcd|cde|def)/i.test(pw)) {
    if (pw.length < SENHA_MINIMA) {
      return {
        level: 1,
        label: 'Fraca',
        isBlocked: true,
        blockReason: 'Sequências simples são facilmente adivinhadas.',
        requirements,
      };
    }
  }

  // Min length enforcement
  if (pw.length < SENHA_MINIMA) {
    return {
      level: 1,
      label: 'Muito curta',
      isBlocked: true,
      blockReason: `A senha deve ter no mínimo ${SENHA_MINIMA} caracteres.`,
      requirements,
    };
  }

  const metCount = requirements.filter((r) => r.met).length;

  if (metCount <= 2)
    return {
      level: 1,
      label: 'Fraca',
      isBlocked: true,
      blockReason: 'Atenda pelo menos 3 requisitos.',
      requirements,
    };
  if (metCount === 3) return { level: 2, label: 'Razoável', isBlocked: false, requirements };
  if (metCount === 4) return { level: 3, label: 'Boa', isBlocked: false, requirements };
  return { level: 4, label: 'Forte', isBlocked: false, requirements };
};

/**
 * Atalho booleano para quem só precisa do veredito: a senha pode ser usada em
 * cadastro ou troca? Senha vazia é recusada (não é "sem opinião" como no medidor).
 */
export const avaliarSenhaAceitavel = (senha: string): boolean =>
  senha.length > 0 && !getPasswordStrength(senha).isBlocked;
