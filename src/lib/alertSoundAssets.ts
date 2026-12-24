/**
 * VISÃO - Arquivos de som de alerta
 *
 * Fonte única dos sons de notificação. Antes havia três caminhos diferentes:
 *
 * - `src/lib/alertSounds.ts` sintetiza bipes com a Web Audio API (continua, é o
 *   som configurável por severidade);
 * - `notificationTypes.ts` apontava para `/sounds/critical.mp3`, arquivo que
 *   NÃO existe em `public/sounds/` — o alerta crítico caía em 404 e ficava mudo;
 * - `useRealtimeAlertNotifications.ts` e `NotificationContext.tsx` baixavam o
 *   som de `https://assets.mixkit.co/...` no momento do alerta.
 *
 * Num produto de vigilância, alarme que depende de CDN de terceiro fica mudo
 * quando aquele host cai ou o firewall do cliente o bloqueia. Os quatro
 * arquivos já estavam versionados em `public/sounds/` (ver o README de lá, que
 * define o papel de cada um); faltava o código usá-los.
 *
 * Os caminhos são servidos a partir de `public/`, então valem como URL absoluta
 * na raiz do site. `src/lib/__tests__/alertSoundAssets.test.ts` confere que cada
 * um existe em disco, para que um rename não volte a produzir 404 silencioso.
 */

/** Papel de cada arquivo, conforme `public/sounds/README.md`. */
export const SONS_DE_ALERTA = {
  /** Notificação geral. */
  notificacao: '/sounds/notification.mp3',
  /** Alerta crítico. */
  critico: '/sounds/alert.mp3',
  /** Aviso. */
  aviso: '/sounds/warning.mp3',
  /** Confirmação de ação. */
  sucesso: '/sounds/success.mp3',
} as const;

export type ChaveDeSom = keyof typeof SONS_DE_ALERTA;

/** Volume padrão por papel, de 0 a 1. O crítico é mais alto de propósito. */
export const VOLUME_PADRAO: Record<ChaveDeSom, number> = {
  notificacao: 0.5,
  critico: 0.7,
  aviso: 0.6,
  sucesso: 0.4,
};
