/**
 * VISÃO — Motor de regras de automação.
 *
 * Dois modos de entrada:
 *   1. LOTE (cron, `{ alerts: [...] }`): vem de `dispatch_pending_rule_alerts`,
 *      que já reivindicou as linhas da fila com lease. Aqui só se avalia e se
 *      fecha cada alerta com `finish_rule_alert`.
 *   2. UNITÁRIO (`{ alert, detection?, testContext? }`): replay manual do modo
 *      teste (replay-rule-execution) sobre um alerta específico.
 *
 * O que mudou em relação à versão anterior (medida em 03/12 contra produção):
 *   - `evaluateCondition` ignorava operador e valor: `people_count` e
 *     `crowd_density` devolviam `true` sempre, e as demais condições comparavam
 *     texto da mensagem. Agora a decisão vem de `engine.ts`, testado.
 *   - `ruleMatchesAlert` fazia `severityLevels.indexOf('critical')` sobre uma
 *     lista que não tinha o valor quando o alerta trazia severidade fora dela,
 *     resultando em -1 e descartando regra crítica.
 *   - `record` inseria `video_clips` com `status: 'recording'` e nenhum blob.
 *     Como a gravação real exige o navegador (`MediaRecorder` em
 *     `useClipStorage`), a ação passa a ser recusada com motivo explícito em
 *     vez de gravar linha falsa no histórico de gravações.
 *   - `dispatch` devolvia `success: true` sem enviar nada. Foi removida: não
 *     existe destino configurado para "equipe de segurança". O editor não a
 *     oferece mais.
 *   - `lockdown` trocava o status de TODAS as câmeras do usuário. Agora toca só
 *     a câmera do evento, via `rule_lockdown_camera`.
 *   - `notify` dispara com limite por janela e só quando o canal tem destino
 *     real configurado — antes, `push` (único canal configurado em produção)
 *     gastava uma edge call por alerta para não entregar nada.
 *   - Toda ação (feita ou recusada) vai para `rule_action_log`, que é o que
 *     permite responder "por que esta regra não disparou?".
 */
import { serve } from 'https://deno.land/std@0.190.0/http/server.ts';
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders } from '../_shared/cors.ts';
import { assertChamadaInterna } from '../_shared/cronGuard.ts';
import { createLogger } from '../_shared/logger.ts';
import {
  fetchZonesById,
  matchesRuleZone,
  type Detection,
  type ZoneRow,
} from '../_shared/zoneMatcher.ts';
import { isTestModeActive } from '../_shared/testMode.ts';
import { cooldownMinutesEfetivo, dentroDaJanela } from '../_shared/notificationWindow.ts';
import { unificarConfigs, type ConfigDeAvisoUnificada } from '../_shared/notificationConfig.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import {
  acaoSujeitaAoArme,
  cameraDesarmada,
  MOTIVO_DESARMADA,
  type SupabaseLike,
} from '../_shared/estadoDeArme.ts';
import { processAutomationRulesSchema, validateInput } from '../_shared/validation.ts';
import {
  DEDUP_WINDOW_MINUTES,
  EDGE_DE_AVISO,
  evaluateRule,
  type AlertLike,
  type EventLike,
  type RuleLike,
} from './engine.ts';

const log = createLogger('process-automation-rules');

interface TestContext {
  userId?: string;
  cameraId?: string;
  ruleId?: string;
}

interface ActionResult {
  action: string;
  outcome: 'done' | 'rejected' | 'skipped' | 'failed';
  detail: string;
}

/** E054: visao unica das linhas ligadas (a tela do Telegram cria uma segunda). */
type NotifConfig = ConfigDeAvisoUnificada;

const MAX_LOTE = 200;

export function parseBatch(raw: unknown): { alerts: AlertLike[] } | null {
  if (!raw || typeof raw !== 'object') return null;
  const body = raw as Record<string, unknown>;
  if (!Array.isArray(body.alerts)) return null;
  const alerts = body.alerts
    .filter((a): a is Record<string, unknown> => !!a && typeof a === 'object')
    .map(toAlert)
    .filter((a): a is AlertLike => a !== null);
  return { alerts };
}

function toAlert(raw: Record<string, unknown>): AlertLike | null {
  // `claim_pending_rule_alerts` devolve `alert_id` (não `id`); aceitar os dois
  // evita que o lote inteiro caia na validação unitária do zod.
  const rawId = raw.id ?? raw.alert_id;
  const id = typeof rawId === 'string' ? rawId : null;
  const userId = typeof raw.user_id === 'string' ? raw.user_id : null;
  if (!id || !userId) return null;
  return {
    id,
    type: String(raw.type ?? ''),
    severity: raw.severity === null || raw.severity === undefined ? null : String(raw.severity),
    message: String(raw.message ?? ''),
    camera_id: typeof raw.camera_id === 'string' ? raw.camera_id : null,
    camera_name: typeof raw.camera_name === 'string' ? raw.camera_name : null,
    timestamp: typeof raw.timestamp === 'string' ? raw.timestamp : new Date().toISOString(),
    user_id: userId,
    is_test: raw.is_test === true,
  };
}

/** Normaliza o evento vindo de `rule_alert_event` (medida + zona). */
function toEvent(raw: unknown): EventLike | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Record<string, unknown>;
  if (typeof e.type !== 'string') return null;
  return {
    type: e.type,
    zone_id: typeof e.zone_id === 'string' ? e.zone_id : null,
    value:
      typeof e.value === 'number'
        ? e.value
        : e.value === null || e.value === undefined || e.value === ''
          ? null
          : Number(e.value),
    object_ids: Array.isArray(e.object_ids) ? e.object_ids.map(String) : [],
  };
}

/**
 * E055: o usuario tem Telegram configurado? Lido de `telegram_user_settings`
 * — o token fica no vault e nunca passa por aqui.
 */
async function temTelegramConfigurado(
  supabase: SupabaseClient,
  userId: string,
  cache: Map<string, Promise<boolean>>
): Promise<boolean> {
  const guardado = cache.get(userId);
  if (guardado) return guardado;
  // `Promise.resolve` porque o builder do supabase-js e `PromiseLike`.
  const consulta = Promise.resolve(
    supabase.from('telegram_user_settings').select('user_id').eq('user_id', userId).limit(1)
  ).then(({ data, error }) => (error ? false : Array.isArray(data) && data.length > 0));
  cache.set(userId, consulta);
  return consulta;
}

function hasDeliverableChannel(
  config: NotifConfig,
  severity: string,
  telegramDisponivel = false
): string[] {
  const filter = (config as unknown as { severity_filter?: string[] }).severity_filter;
  if (Array.isArray(filter) && filter.length > 0 && !filter.includes(severity)) return [];
  const channels = Array.isArray(config.channels) ? config.channels : [];
  // `push` e `sound` são entregues pelo próprio navegador via Realtime na
  // tabela `alerts`; chamar a edge não entrega nada e só consome invocação.
  return channels.filter((c) => {
    if (c === 'email') return (config.email_recipients ?? []).length > 0;
    // 'sms' e o valor gravado pela UI (rotulo "SMS/WhatsApp") — entrega por WhatsApp.
    if (c === 'whatsapp' || c === 'sms') return (config.phone_recipients ?? []).length > 0;
    if (c === 'webhook') return (config.webhook_urls ?? []).length > 0;
    // E055: antes o Telegram era descartado aqui, entao quem ligava o canal na
    // tela nunca recebia aviso das regras.
    if (c === 'telegram') return telegramDisponivel;
    return false;
  });
}

/**
 * Já houve notificação desta regra para esta câmera na janela?
 * A câmera é o critério, não o alerta: câmera offline gera ~293 alertas por
 * dia, e cada um não pode virar uma nova notificação.
 */
async function alreadyDelivered(
  supabase: SupabaseClient,
  ruleId: string,
  alert: AlertLike,
  cooldownMin: number = DEDUP_WINDOW_MINUTES
): Promise<boolean> {
  const since = new Date(Date.now() - cooldownMin * 60_000).toISOString();
  const { data, error } = await supabase
    .from('rule_action_log')
    .select('alert_id, alerts!inner(camera_id)')
    .eq('rule_id', ruleId)
    .eq('action', 'notify')
    .eq('outcome', 'done')
    .gte('created_at', since)
    .eq('alerts.camera_id', alert.camera_id ?? '00000000-0000-0000-0000-000000000000')
    .limit(1);
  if (error) {
    log.warn('dedup notify falhou', { error: error.message });
    return false;
  }
  return (data ?? []).length > 0;
}

/**
 * Acao `record`: pede a gravacao do trecho do alerta no NVR (N-085/N-086/N-087).
 *
 * Antes a acao era recusada ("exige o navegador"), o que mantinha
 * `video_clips` e `nvr_recording_downloads` permanentemente vazios. O servidor
 * nao tem as credenciais HTTP-CGI do NVR (so o navegador as possui, ver
 * `NvrDownloadsPage`), entao a edge notifica o dono pela mesma config de
 * notificacao da regra com o link do painel de downloads, onde o trecho e
 * baixado em um clique. Nada e inventado: sem canal, a acao e reportada como
 * recusada com o motivo real.
 */
async function requestNvrRecording(
  supabase: SupabaseClient,
  alert: AlertLike,
  notifCache: Map<string, Promise<NotifConfig | null>>,
  telegramCache: Map<string, Promise<boolean>>
): Promise<ActionResult> {
  const action = 'record';
  if (!alert.camera_id) {
    return { action, outcome: 'rejected', detail: 'Alerta sem câmera' };
  }

  const { data: camera, error: camErr } = await supabase
    .from('cameras')
    .select('id, name, nvr_id')
    .eq('id', alert.camera_id)
    .eq('user_id', alert.user_id)
    .maybeSingle();

  if (camErr) return { action, outcome: 'failed', detail: camErr.message };
  if (!camera?.nvr_id) {
    return {
      action,
      outcome: 'skipped',
      detail: 'Câmera sem NVR: gravação por regra exige NVR (use o clipe do navegador)',
    };
  }

  const config = await getNotificationConfigCached(supabase, alert.user_id, notifCache);
  if (!config) {
    return {
      action,
      outcome: 'rejected',
      detail: 'Sem canal de notificação configurado para avisar sobre a gravação',
    };
  }
  const temTelegram = await temTelegramConfigurado(supabase, alert.user_id, telegramCache);
  const channels = hasDeliverableChannel(config, alert.severity ?? 'medium', temTelegram);
  if (channels.length === 0) {
    return { action, outcome: 'rejected', detail: 'Nenhum canal de notificação disponível' };
  }
  if (!dentroDaJanela(config)) {
    return {
      action,
      outcome: 'skipped',
      detail: 'Fora da janela de horário configurada para notificações',
    };
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const t0 = new Date(alert.timestamp).getTime();
  const anchor = Number.isFinite(t0) ? t0 : Date.now();
  const startTime = new Date(anchor - 10_000).toISOString();
  const endTime = new Date(anchor + 20_000).toISOString();

  const res = await fetch(`${supabaseUrl}/functions/v1/${EDGE_DE_AVISO}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${serviceKey}`,
      'x-idempotency-key': `rule-${alert.id}-record`,
    },
    body: JSON.stringify({
      alertId: alert.id,
      type: alert.type,
      severity: alert.severity ?? 'medium',
      message: `Gravação solicitada: ${camera.name ?? 'Câmera'} de ${startTime} a ${endTime}. Abra /nvr-downloads para baixar o trecho.`,
      cameraName: alert.camera_name || camera.name || 'Câmera',
      timestamp: alert.timestamp,
      channels,
      recipients: {
        emails: config.email_recipients ?? [],
        phones: config.phone_recipients ?? [],
        webhookUrls: config.webhook_urls ?? [],
      },
    }),
  });

  const payload = await res.json().catch(() => ({}));
  const failed = Object.entries(
    (payload?.results ?? {}) as Record<string, { success?: boolean; error?: string }>
  )
    .filter(([, r]) => !r.success)
    .map(([ch, r]) => `${ch}: ${r.error ?? 'falhou'}`);
  if (!res.ok || failed.length > 0) {
    return {
      action,
      outcome: 'failed',
      detail: `HTTP ${res.status} ao avisar sobre a gravação ${failed.join('; ')}`.trim(),
    };
  }
  return {
    action,
    outcome: 'done',
    detail: `Gravação solicitada via ${channels.join(', ')} (${camera.name ?? camera.id})`,
  };
}

async function executeActions(
  supabase: SupabaseClient,
  rule: RuleLike,
  alert: AlertLike,
  notifCache: Map<string, Promise<NotifConfig | null>>,
  telegramCache: Map<string, Promise<boolean>>,
  ruleTestMode: boolean
): Promise<ActionResult[]> {
  const results: ActionResult[] = [];
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const actions = Array.isArray(rule.actions) ? rule.actions : [];

  // E069: câmera desarmada não avisa nem grava, mas continua registrando o
  // alerta e mantendo lockdown. Lido uma vez por alerta, fora do laço.
  let desarmada: boolean | null = null;
  const estaDesarmada = async () => {
    if (desarmada === null)
      desarmada = await cameraDesarmada(supabase as unknown as SupabaseLike, alert.camera_id);
    return desarmada;
  };

  for (const action of actions) {
    try {
      if (acaoSujeitaAoArme(action) && !ruleTestMode && (await estaDesarmada())) {
        results.push({ action, outcome: 'skipped', detail: MOTIVO_DESARMADA });
        continue;
      }
      switch (action) {
        case 'alert':
          // O alerta já existe: a ação "Criar Alerta" da regra é o próprio
          // gatilho, não um efeito novo. Registrar é o correto — criar um
          // segundo alerta duplicaria o evento e realimentaria o motor.
          results.push({
            action,
            outcome: 'done',
            detail: 'Regra anotada no alerta que a disparou (sem alerta duplicado)',
          });
          break;

        case 'notify': {
          if (ruleTestMode) {
            results.push({ action, outcome: 'skipped', detail: 'Modo teste ativo' });
            break;
          }
          const config = await getNotificationConfigCached(supabase, alert.user_id, notifCache);
          if (!config) {
            results.push({
              action,
              outcome: 'rejected',
              detail: 'Sem configuração de notificação',
            });
            break;
          }
          const temTelegram = await temTelegramConfigurado(supabase, alert.user_id, telegramCache);
          const channels = hasDeliverableChannel(config, alert.severity ?? 'low', temTelegram);
          if (channels.length === 0) {
            results.push({
              action,
              outcome: 'rejected',
              detail:
                'Nenhum canal configurado entrega alerta (push/som são entregues pelo app via Realtime)',
            });
            break;
          }
          if (!dentroDaJanela(config)) {
            results.push({
              action,
              outcome: 'skipped',
              detail: 'Fora da janela de horário configurada para notificações',
            });
            break;
          }
          const cooldownMin = cooldownMinutesEfetivo(config);
          if (await alreadyDelivered(supabase, rule.id, alert, cooldownMin)) {
            results.push({
              action,
              outcome: 'skipped',
              detail: `Já notificado para esta câmera nos últimos ${cooldownMin} min`,
            });
            break;
          }
          const res = await fetch(`${supabaseUrl}/functions/v1/${EDGE_DE_AVISO}`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${serviceKey}`,
              'Content-Type': 'application/json',
              'x-idempotency-key': `rule-${rule.id}-alert-${alert.id}`,
            },
            body: JSON.stringify({
              alertId: alert.id,
              type: alert.type,
              severity: alert.severity ?? 'medium',
              message: alert.message.slice(0, 2000) || 'Alerta',
              cameraName: alert.camera_name || 'Câmera',
              timestamp: alert.timestamp,
              channels,
              recipients: {
                emails: config.email_recipients ?? [],
                phones: config.phone_recipients ?? [],
                webhookUrls: config.webhook_urls ?? [],
              },
            }),
          });
          const payload = await res.json().catch(() => ({}));
          const failed = Object.entries(
            (payload?.results ?? {}) as Record<string, { success?: boolean; error?: string }>
          )
            .filter(([, r]) => !r.success)
            .map(([ch, r]) => `${ch}: ${r.error ?? 'falhou'}`);
          if (!res.ok || failed.length > 0) {
            results.push({
              action,
              outcome: 'failed',
              detail: `HTTP ${res.status} ${failed.join('; ')}`.trim(),
            });
            break;
          }
          results.push({
            action,
            outcome: 'done',
            detail: `Notificado via ${channels.join(', ')}`,
          });
          break;
        }

        case 'record': {
          results.push(await requestNvrRecording(supabase, alert, notifCache, telegramCache));
          break;
        }

        case 'lockdown': {
          if (ruleTestMode) {
            results.push({ action, outcome: 'skipped', detail: 'Modo teste ativo' });
            break;
          }
          const { data, error } = await supabase.rpc('rule_lockdown_camera', {
            p_camera_id: alert.camera_id,
            p_user_id: alert.user_id,
          });
          if (error) {
            results.push({ action, outcome: 'failed', detail: error.message });
            break;
          }
          results.push({
            action,
            outcome: data ? 'done' : 'rejected',
            detail: data
              ? `Câmera ${alert.camera_name ?? alert.camera_id} marcada como alerta`
              : 'Câmera do alerta não encontrada ou offline (status preservado)',
          });
          break;
        }

        case 'dispatch':
          results.push({
            action,
            outcome: 'skipped',
            detail: 'Ação removida: nenhum destino de equipe de segurança está configurado',
          });
          break;

        case 'arm':
        case 'disarm': {
          if (ruleTestMode) {
            results.push({ action, outcome: 'skipped', detail: 'Modo teste ativo' });
            break;
          }
          if (!alert.camera_id) {
            results.push({ action, outcome: 'rejected', detail: 'Alerta sem câmera' });
            break;
          }
          // Mesma tabela que o app usa (useArmDisarm): armar/desarmar a câmera
          // do alerta passa a ter efeito real no painel de alarmes.
          const { error: armError } = await supabase.from('arm_disarm_states').upsert(
            {
              user_id: alert.user_id,
              camera_id: alert.camera_id,
              state: action === 'arm' ? 'armed' : 'disarmed',
              armed_by_email: action === 'arm' ? 'regra-automacao' : null,
              armed_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'camera_id' }
          );
          results.push({
            action,
            outcome: armError ? 'failed' : 'done',
            detail: armError
              ? armError.message
              : `Câmera ${alert.camera_name ?? alert.camera_id} ${action === 'arm' ? 'armada' : 'desarmada'}`,
          });
          break;
        }

        case 'panic': {
          if (ruleTestMode) {
            results.push({ action, outcome: 'skipped', detail: 'Modo teste ativo' });
            break;
          }
          // Alerta de pânico é um alerta novo, de tipo próprio, para a mesma
          // câmera — o que a operação espera ao acionar emergência.
          const { error: panicError } = await supabase.from('alerts').insert({
            camera_id: alert.camera_id,
            camera_name: alert.camera_name,
            type: 'panic',
            severity: 'critical',
            message: `Alerta de pânico acionado pela regra "${rule.name}"`,
            timestamp: new Date().toISOString(),
            user_id: alert.user_id,
            is_test: false,
          });
          results.push({
            action,
            outcome: panicError ? 'failed' : 'done',
            detail: panicError ? panicError.message : 'Alerta de pânico registrado',
          });
          break;
        }

        case 'trigger_output': {
          if (ruleTestMode) {
            results.push({ action, outcome: 'skipped', detail: 'Acionamento simulado [teste]' });
            break;
          }
          const { data: eligible } = await supabase.rpc('rule_eligible_io_port', {
            p_camera_id: alert.camera_id,
            p_user_id: alert.user_id,
          });
          const port = Array.isArray(eligible) ? eligible[0] : null;
          if (!port) {
            results.push({
              action,
              outcome: 'rejected',
              detail: 'Nenhuma saída de alarme habilitada nesta câmera',
            });
            break;
          }
          if ((port.cooldown_remaining_ms ?? 0) > 0) {
            results.push({
              action,
              outcome: 'skipped',
              detail: `Em intervalo mínimo (${port.cooldown_remaining_ms} ms restantes)`,
            });
            break;
          }
          const { error: ioError } = await supabase.functions.invoke('camera-io-control', {
            body: {
              action: 'actuate',
              camera_id: alert.camera_id,
              port_id: port.port_id,
              command: 'pulse',
              origin: 'rule',
              origin_ref: rule.id,
            },
          });
          results.push({
            action,
            outcome: ioError ? 'failed' : 'done',
            detail: ioError
              ? ioError.message
              : `Saída ${port.port_token} pulsada por ${port.pulse_ms} ms`,
          });
          break;
        }

        default:
          results.push({ action, outcome: 'rejected', detail: `Ação desconhecida: ${action}` });
      }
    } catch (error) {
      results.push({
        action,
        outcome: 'failed',
        detail: error instanceof Error ? error.message : 'Erro desconhecido',
      });
    }
  }
  return results;
}

async function getNotificationConfigCached(
  supabase: SupabaseClient,
  userId: string,
  cache: Map<string, Promise<NotifConfig | null>>
): Promise<NotifConfig | null> {
  const existing = cache.get(userId);
  if (existing) return existing;
  const promise = (async (): Promise<NotifConfig | null> => {
    // E054: todas as linhas ligadas, nao uma so — duas linhas viravam "sem configuracao".
    const { data, error } = await supabase
      .from('notification_configs')
      .select(
        'id, name, channels, email_recipients, phone_recipients, webhook_urls, severity_filter, cooldown_minutes, schedule_enabled, schedule_start_time, schedule_end_time, schedule_days, updated_at'
      )
      .eq('user_id', userId)
      .eq('enabled', true);
    if (error) log.warn('leitura de notification_configs falhou', { error: error.message });
    const config = unificarConfigs(data as never);
    return config.linhas === 0 ? null : config;
  })();
  cache.set(userId, promise);
  return promise;
}

async function logAction(
  supabase: SupabaseClient,
  rule: RuleLike,
  alert: AlertLike,
  result: ActionResult,
  isTest: boolean
): Promise<void> {
  const { error } = await supabase.from('rule_action_log').insert({
    rule_id: rule.id,
    alert_id: alert.id,
    user_id: alert.user_id,
    action: result.action,
    outcome: result.outcome,
    detail: result.detail.slice(0, 1000),
    is_test: isTest,
  });
  if (error) log.warn('rule_action_log insert falhou', { error: error.message });
}

async function logExecution(
  supabase: SupabaseClient,
  rule: RuleLike,
  alert: AlertLike,
  results: ActionResult[],
  startedAt: number,
  isTest: boolean
): Promise<void> {
  const failures = results.filter((r) => r.outcome === 'failed');
  const status =
    failures.length === 0 ? 'success' : failures.length === results.length ? 'error' : 'partial';
  const { error } = await supabase.from('rule_executions').insert({
    rule_id: rule.id,
    user_id: alert.user_id,
    alert_id: alert.id,
    triggered_at: new Date().toISOString(),
    actions_executed: results.map((r) => r.action),
    status,
    error_message: failures.length
      ? failures.map((f) => `${f.action}: ${f.detail}`).join('; ')
      : null,
    execution_time_ms: Date.now() - startedAt,
    is_test: isTest,
  });
  if (error) log.warn('rule_executions insert falhou', { error: error.message });
}

/**
 * Prova de que o evento ocorreu dentro do perímetro da regra.
 * - regra sem zona: sempre provado;
 * - evento em zona: a zona do evento precisa ser a da regra (e ativa);
 * - sem zona no evento: cai no matcher espacial (bbox/ponto) e, sem bbox,
 *   fica fail-closed.
 */
function zoneProven(
  rule: RuleLike,
  event: EventLike | null,
  detection: Detection | null,
  zonesById: Map<string, ZoneRow>
): boolean {
  if (!rule.zone_id) return true;
  if (event?.zone_id) {
    return event.zone_id === rule.zone_id && zonesById.get(rule.zone_id)?.is_active === true;
  }
  return matchesRuleZone(rule, detection, zonesById, { requireDetection: true });
}

async function processAlert(
  supabase: SupabaseClient,
  alert: AlertLike,
  opts: {
    detection?: unknown;
    testContext?: TestContext;
    rulesByUser: Map<string, RuleLike[]>;
    notifCache: Map<string, Promise<NotifConfig | null>>;
    telegramCache: Map<string, Promise<boolean>>;
  }
): Promise<{ alert_id: string; rules_evaluated: number; matched: unknown[] }> {
  let rules = opts.rulesByUser.get(alert.user_id);
  if (!rules) {
    const { data, error } = await supabase
      .from('rules')
      .select('*')
      .eq('user_id', alert.user_id)
      .eq('is_active', true);
    if (error) throw new Error(`rules: ${error.message}`);
    rules = (data ?? []) as RuleLike[];
    opts.rulesByUser.set(alert.user_id, rules);
  }

  // Evento associado: é o que dá a medida numérica das condições.
  let event: EventLike | null = null;
  if (alert.camera_id) {
    const { data } = await supabase.rpc('rule_alert_event', {
      p_camera_id: alert.camera_id,
      p_alert_ts: alert.timestamp,
      p_janela_segundos: 300,
    });
    event = toEvent(data);
  }

  const zoneIds = rules.map((r) => r.zone_id).filter((z): z is string => !!z);
  const zonesById: Map<string, ZoneRow> =
    zoneIds.length > 0
      ? await fetchZonesById(supabase, alert.user_id, zoneIds)
      : new Map<string, ZoneRow>();

  // `detection` só existe no modo unitário (replay); no lote, a prova espacial
  // vem do evento. `requireDetection` é ligado para que regra com perímetro
  // não dispare por alerta sem bbox nem evento em zona.
  const detection = (opts.detection ?? null) as Detection | null;

  const matched: Array<{
    rule_id: string;
    rule_name: string;
    is_test: boolean;
    actions: ActionResult[];
  }> = [];

  for (const rule of rules) {
    const evaluation = evaluateRule(rule, alert, { event });
    if (!evaluation.matched) continue;
    if (!zoneProven(rule, event, detection, zonesById)) {
      // Regra com perímetro e evento sem zona: não há como provar que o objeto
      // estava dentro da área. Recusa registrada, não silêncio.
      await logAction(
        supabase,
        rule,
        alert,
        {
          action: 'zone',
          outcome: 'rejected',
          detail: 'Evento sem zona nem detecção espacial: perímetro da regra não comprovado',
        },
        false
      );
      continue;
    }
    const startedAt = Date.now();
    const testContext: TestContext = {
      userId: opts.testContext?.userId ?? alert.user_id,
      cameraId: opts.testContext?.cameraId ?? alert.camera_id ?? undefined,
      ruleId: opts.testContext?.ruleId ?? rule.id,
    };
    const isTest = alert.is_test === true || (await isTestModeActive(testContext));
    const results = await executeActions(
      supabase,
      rule,
      alert,
      opts.notifCache,
      opts.telegramCache,
      isTest
    );
    for (const result of results) {
      if (result.outcome !== 'skipped') await logAction(supabase, rule, alert, result, isTest);
    }
    if (results.some((r) => r.outcome === 'done' || r.outcome === 'failed')) {
      await logExecution(supabase, rule, alert, results, startedAt, isTest);
    }
    matched.push({ rule_id: rule.id, rule_name: rule.name, is_test: isTest, actions: results });
  }

  return { alert_id: alert.id, rules_evaluated: rules.length, matched };
}

const handler = async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  // Rotina do banco (`x-cron-secret`) ou replay-rule-execution (service_role).
  const recusa = assertChamadaInterna(req, corsHeaders);
  if (recusa) return recusa;
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'method_not_allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const rl = checkRateLimit(req, RATE_LIMITS.standard, 'process-rules', corsHeaders);
  if (!rl.allowed) return rl.response;

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, serviceKey);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'invalid_json' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const parsed = parseBatch(body);
  if (!parsed) {
    const validation = validateInput(processAutomationRulesSchema, body, corsHeaders);
    if (!validation.success) return validation.response;
  }
  // A partir daqui `body` já é: lote (`{alerts}`) ou unitário validado pelo zod.

  const rulesByUser = new Map<string, RuleLike[]>();
  const notifCache = new Map<string, Promise<NotifConfig | null>>();
  // E055: uma consulta por usuario por lote, nao por alerta.
  const telegramCache = new Map<string, Promise<boolean>>();

  // ── Modo lote (cron) ───────────────────────────────────────────────────────
  if (parsed && 'alerts' in parsed) {
    const alerts = parsed.alerts.slice(0, MAX_LOTE);
    const done = log.time('process-rules-lote');
    const results: Array<{
      alert_id: string;
      ok: boolean;
      rules_evaluated?: number;
      matched?: unknown[];
      error?: string;
    }> = [];
    for (const alert of alerts) {
      try {
        const out = await processAlert(supabase, alert, {
          rulesByUser,
          notifCache,
          telegramCache,
        });
        results.push({ ok: true, ...out });
        await supabase.rpc('finish_rule_alert', {
          p_alert_id: alert.id,
          p_ok: true,
          p_error: null,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'erro_unknown';
        log.error('Falha ao processar alerta', { alertId: alert.id, error: message });
        results.push({ alert_id: alert.id, ok: false, error: message });
        // Devolve à fila com o erro: o lease expira e uma nova tentativa ocorre.
        await supabase.rpc('finish_rule_alert', {
          p_alert_id: alert.id,
          p_ok: false,
          p_error: message,
        });
      }
    }
    done();
    const processed = results.filter((r) => r.ok).length;
    log.info('Lote processado', { total: alerts.length, processed });
    return new Response(
      JSON.stringify({
        success: processed === alerts.length,
        alerts_received: alerts.length,
        alerts_processed: processed,
        matched: results.reduce((n, r) => n + (r.matched?.length ?? 0), 0),
        results,
      }),
      {
        status: processed === alerts.length ? 200 : 207,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }

  // ── Modo unitário (replay manual) ──────────────────────────────────────────
  const done = log.time('process-rules');
  try {
    const unitary = body as { alert: AlertLike; detection?: unknown; testContext?: TestContext };
    const out = await processAlert(supabase, unitary.alert, {
      detection: unitary.detection,
      testContext: unitary.testContext,
      rulesByUser,
      notifCache,
      telegramCache,
    });
    done();
    return new Response(
      JSON.stringify({
        success: true,
        alert_id: out.alert_id,
        rules_evaluated: out.rules_evaluated,
        rules_matched: out.matched.length,
        executions: out.matched,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    log.error('Unhandled error', { error: message });
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
};

serve(handler);
