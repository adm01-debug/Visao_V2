/**
 * Janela de entrega e cooldown de notificacao (N-054).
 *
 * `notification_configs` guarda `cooldown_minutes`, `schedule_enabled`,
 * `schedule_start_time`, `schedule_end_time` e `schedule_days`, e a tela
 * `ScheduleTab.tsx` edita os cinco. Medido em 2026-12-09, nenhum consumidor de
 * runtime lia esses campos: o motor de regras usava 10 minutos fixos e
 * ignorava a janela de horario. A configuracao existia apenas como promessa de
 * tela.
 *
 * Fuso: a tabela nao guarda `timezone` (so `camera_schedules` e
 * `timelapse_configs` guardam). O horario gravado pela tela e o do usuario,
 * entao a comparacao usa `America/Sao_Paulo` por padrao, com override por
 * `NOTIFICATION_TIMEZONE`. Sem isso, `new Date().getHours()` daria a hora do
 * servidor (UTC) e a janela ficaria 3 horas deslocada.
 */

/** Fuso usado quando o projeto nao define `NOTIFICATION_TIMEZONE`. */
export const NOTIFICATION_TIMEZONE = 'America/Sao_Paulo';

/** Piso do cooldown, em minutos. */
export const COOLDOWN_MIN_MINUTES = 1;
/** Teto do cooldown, em minutos (24h). */
export const COOLDOWN_MAX_MINUTES = 1440;

export interface DeliveryScheduleConfig {
  cooldown_minutes?: number | null;
  schedule_enabled?: boolean | null;
  schedule_start_time?: string | null;
  schedule_end_time?: string | null;
  schedule_days?: number[] | null;
}

/**
 * Cooldown efetivo do usuario. Valor ausente ou invalido cai no piso, que e o
 * comportamento anterior (10 min fixos era o dedup antigo; 1 min e o piso
 * aceito pela tela).
 */
export function cooldownMinutesEfetivo(
  config: DeliveryScheduleConfig | null | undefined,
  fallback = 5
): number {
  const bruto = config?.cooldown_minutes;
  const raw =
    bruto === null || bruto === undefined || bruto === ('' as unknown) ? Number.NaN : Number(bruto);
  if (!Number.isFinite(raw)) {
    return Math.min(COOLDOWN_MAX_MINUTES, Math.max(COOLDOWN_MIN_MINUTES, Math.round(fallback)));
  }
  return Math.min(COOLDOWN_MAX_MINUTES, Math.max(COOLDOWN_MIN_MINUTES, Math.round(raw)));
}

/** 'HH:MM' ou 'HH:MM:SS' -> minutos desde a meia-noite. `null` se invalido. */
export function minutosDoDia(valor: string | null | undefined): number | null {
  if (typeof valor !== 'string') return null;
  const m = valor.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const hora = Number(m[1]);
  const minuto = Number(m[2]);
  if (hora > 23 || minuto > 59) return null;
  return hora * 60 + minuto;
}

function diaSemanaIndice(nome: string): number | null {
  const mapa: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return mapa[nome] ?? null;
}

interface MomentoLocal {
  dia: number;
  minutos: number;
}

function momentoNoFuso(now: Date, timeZone: string): MomentoLocal {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = fmt.formatToParts(now);
    const valor = (tipo: string) => parts.find((p) => p.type === tipo)?.value ?? '';
    const dia = diaSemanaIndice(valor('weekday')) ?? now.getUTCDay();
    const hora = Number(valor('hour')) % 24;
    const minuto = Number(valor('minute'));
    const minutos =
      (Number.isFinite(hora) ? hora : 0) * 60 + (Number.isFinite(minuto) ? minuto : 0);
    return { dia, minutos };
  } catch {
    return { dia: now.getUTCDay(), minutos: now.getUTCHours() * 60 + now.getUTCMinutes() };
  }
}

/**
 * O usuario aceita notificacao agora?
 *
 * Regras:
 *  - `schedule_enabled` falso ou ausente => sempre dentro;
 *  - `schedule_days` vazio => todos os dias;
 *  - horario incompleto/invalido => nao bloqueia (configuracao pela metade nao
 *    pode silenciar alerta de seguranca);
 *  - janela que cruza a meia-noite (ex.: 22:00 -> 06:00) e suportada.
 */
export function dentroDaJanela(
  config: DeliveryScheduleConfig | null | undefined,
  now: Date = new Date(),
  timeZone: string = NOTIFICATION_TIMEZONE
): boolean {
  if (!config?.schedule_enabled) return true;

  const { dia, minutos } = momentoNoFuso(now, timeZone);

  const dias = Array.isArray(config.schedule_days) ? config.schedule_days : [];
  if (dias.length > 0 && !dias.includes(dia)) return false;

  const inicio = minutosDoDia(config.schedule_start_time);
  const fim = minutosDoDia(config.schedule_end_time);
  if (inicio === null || fim === null) return true;
  if (inicio === fim) return true;

  if (inicio < fim) return minutos >= inicio && minutos < fim;
  return minutos >= inicio || minutos < fim;
}
