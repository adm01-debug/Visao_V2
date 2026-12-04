import { avaliarSenhaAceitavel, SENHA_MINIMA } from '@/lib/passwordPolicy';

export const VALIDATION = {
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PASSWORD_MIN_LENGTH: SENHA_MINIMA,
  USERNAME_MIN_LENGTH: 3,
  USERNAME_MAX_LENGTH: 20,
  NAME_MAX_LENGTH: 100,
  DESCRIPTION_MAX_LENGTH: 500,
} as const;

export const validateEmail = (email: string): boolean => VALIDATION.EMAIL_REGEX.test(email);
/**
 * Delega à política única (`@/lib/passwordPolicy`). O regex anterior,
 * `/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/`, tinha whitelist de
 * caracteres: recusava senha forte com `-`, `#`, `_` ou espaço, e não checava
 * senha vazada. Estava sem nenhum importador, então nada dependia dele.
 */
export const validatePassword = (password: string): boolean => avaliarSenhaAceitavel(password);
