// App Constants - VISÃO
export const APP_NAME = 'VISÃO';
export const APP_VERSION = '1.0.0';
export const API_TIMEOUT = 30000;
export const REFRESH_INTERVAL = 5000;
export const MAX_CAMERAS = 16;
export const MAX_ZONES = 50;
export const MAX_RULES = 100;
// Fonte unica dos idiomas: `src/i18n/index.ts` deriva `supportedLngs` daqui.
// Só entra aqui quem tem arquivo em `src/i18n/locales/` — idioma anunciado sem
// tradução vira botão que não muda nada.
export const SUPPORTED_LANGUAGES = ['pt-BR', 'en-US'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE = 'pt-BR';
export const STORAGE_KEYS = {
  THEME: 'visao_theme',
  LANGUAGE: 'visao_language',
  SETTINGS: 'visao_settings',
  TOKEN: 'visao_token',
  PWA_MIGRATION_DISMISSED: 'visao_pwa_migration_dismissed_v1',
};
