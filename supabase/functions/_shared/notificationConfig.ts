import type { DeliveryScheduleConfig } from './notificationWindow.ts';

/**
 * N-053/N-054 (E054): a tela do Telegram cria uma segunda linha em
 * `notification_configs`. Ler com `maybeSingle` transformava "duas linhas" em
 * "sem configuracao" e o alerta morria; ler com `limit(1)` pegava uma linha
 * qualquer e ignorava janela e cooldown da linha que o usuario configura.
 *
 * Aqui as linhas ligadas do usuario sao juntadas em uma so visao:
 *  - canais, destinatarios e filtro de severidade: uniao (quem ligou em
 *    qualquer linha quer receber);
 *  - janela e cooldown: vêm da linha principal (a que tem nome de verdade);
 *    a linha do Telegram nao tem horario proprio e nao pode zerar o silencio.
 */

export const CANAIS_DE_AVISO = ['email', 'telegram', 'sms', 'webhook', 'push'] as const;

/** Nome fixo da linha criada pela tela de Telegram (`telegram-config/index.ts`). */
export const NOME_CONFIG_TELEGRAM = 'Telegram';

export interface LinhaDeConfig {
  id?: string | null;
  name?: string | null;
  channels?: unknown;
  email_recipients?: unknown;
  phone_recipients?: unknown;
  webhook_urls?: unknown;
  severity_filter?: unknown;
  cooldown_minutes?: number | null;
  schedule_enabled?: boolean | null;
  schedule_start_time?: string | null;
  schedule_end_time?: string | null;
  schedule_days?: number[] | null;
  updated_at?: string | null;
}

export interface ConfigDeAvisoUnificada {
  channels: string[];
  email_recipients: string[];
  phone_recipients: string[];
  webhook_urls: string[];
  severity_filter: string[];
  cooldown_minutes: number | null;
  schedule_enabled: boolean | null;
  schedule_start_time: string | null;
  schedule_end_time: string | null;
  schedule_days: number[] | null;
  /** Linhas ligadas que entraram na junção — util para log e diagnóstico. */
  linhas: number;
}

/** Linha criada pela tela de Telegram (nao manda a janela de silencio). */
export function ehLinhaDeTelegram(linha: LinhaDeConfig): boolean {
  if (linha.name === NOME_CONFIG_TELEGRAM) return true;
  const canais = Array.isArray(linha.channels) ? linha.channels : [];
  return canais.length === 1 && canais[0] === 'telegram';
}

function texto(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x !== '') : [];
}

function unicos(v: string[]): string[] {
  return [...new Set(v)];
}

const vazio = (): ConfigDeAvisoUnificada => ({
  channels: [],
  email_recipients: [],
  phone_recipients: [],
  webhook_urls: [],
  severity_filter: [],
  cooldown_minutes: null,
  schedule_enabled: null,
  schedule_start_time: null,
  schedule_end_time: null,
  schedule_days: null,
  linhas: 0,
});

/**
 * Junta as linhas ligadas. Zero linhas devolve a visao vazia (nunca silencia
 * decisao de terceiro: quem chama decide o que fazer sem canal).
 */
export function unificarConfigs(
  linhas: LinhaDeConfig[] | null | undefined
): ConfigDeAvisoUnificada {
  const validas = (Array.isArray(linhas) ? linhas : []).filter(
    (l): l is LinhaDeConfig => !!l && typeof l === 'object'
  );
  if (validas.length === 0) return vazio();
  if (validas.length === 1) {
    const l = validas[0];
    return {
      channels: unicos(texto(l.channels).filter((c) => CANAIS_DE_AVISO.includes(c as never))),
      email_recipients: unicos(texto(l.email_recipients)),
      phone_recipients: unicos(texto(l.phone_recipients)),
      webhook_urls: unicos(texto(l.webhook_urls)),
      severity_filter: unicos(texto(l.severity_filter)),
      cooldown_minutes: typeof l.cooldown_minutes === 'number' ? l.cooldown_minutes : null,
      schedule_enabled: typeof l.schedule_enabled === 'boolean' ? l.schedule_enabled : null,
      schedule_start_time: l.schedule_start_time ?? null,
      schedule_end_time: l.schedule_end_time ?? null,
      schedule_days: Array.isArray(l.schedule_days) ? l.schedule_days : null,
      linhas: 1,
    };
  }

  // Linha principal = a mais "completa"; entre iguais, a atualizada por ultimo.
  const peso = (l: LinhaDeConfig) =>
    (ehLinhaDeTelegram(l) ? 0 : 100) +
    (l.schedule_enabled ? 10 : 0) +
    (l.cooldown_minutes !== null && l.cooldown_minutes !== undefined ? 5 : 0) +
    texto(l.channels).length;
  const principal = validas.reduce((melhor, l) => {
    if (peso(l) !== peso(melhor)) return peso(l) > peso(melhor) ? l : melhor;
    const a = l.updated_at ?? '';
    const b = melhor.updated_at ?? '';
    return a > b ? l : melhor;
  });

  const canais = unicos(
    validas.flatMap((l) => texto(l.channels).filter((c) => CANAIS_DE_AVISO.includes(c as never)))
  );
  const juntar = (campo: 'email_recipients' | 'phone_recipients' | 'webhook_urls') =>
    unicos(validas.flatMap((l) => texto(l[campo])));

  return {
    channels: canais,
    email_recipients: juntar('email_recipients'),
    phone_recipients: juntar('phone_recipients'),
    webhook_urls: juntar('webhook_urls'),
    severity_filter: unicos(validas.flatMap((l) => texto(l.severity_filter))),
    cooldown_minutes:
      typeof principal.cooldown_minutes === 'number' ? principal.cooldown_minutes : null,
    schedule_enabled:
      typeof principal.schedule_enabled === 'boolean' ? principal.schedule_enabled : null,
    schedule_start_time: principal.schedule_start_time ?? null,
    schedule_end_time: principal.schedule_end_time ?? null,
    schedule_days: Array.isArray(principal.schedule_days) ? principal.schedule_days : null,
    linhas: validas.length,
  };
}

/** Visão achatada para `dentroDaJanela`, que só olha a agenda. */
export function agendaDe(config: ConfigDeAvisoUnificada | null): DeliveryScheduleConfig | null {
  if (!config) return null;
  return {
    schedule_enabled: config.schedule_enabled,
    schedule_start_time: config.schedule_start_time,
    schedule_end_time: config.schedule_end_time,
    schedule_days: config.schedule_days,
  } as DeliveryScheduleConfig;
}

/** Severidade aceita quando ha filtro; sem filtro, tudo passa. */
export function severidadeAceita(
  config: ConfigDeAvisoUnificada | null,
  severidade: string | null | undefined
): boolean {
  const filtro = config?.severity_filter ?? [];
  if (filtro.length === 0) return true;
  return typeof severidade === 'string' && filtro.includes(severidade);
}
