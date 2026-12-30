import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { sendAlertNotificationSchema, validateInput } from '../_shared/validation.ts';
import { checkRateLimit, RATE_LIMITS } from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';
import { withIdempotency } from '../_shared/idempotency.ts';
import { fetchWithTimeout, DEFAULT_TIMEOUTS } from '../_shared/timeout.ts';
import { fetchWithRetry } from '../_shared/retry.ts';
import { signWebhook } from '../_shared/webhookHmac.ts';
import { vereditoDeWebhook } from '../_shared/webhookOutcome.ts';
import {
  montarRegistroDeEntrega,
  gravarEntregasDeWebhook,
  latenciaDoAlerta,
  type RegistroDeEntrega,
} from '../_shared/webhookDeliveryLog.ts';
import {
  canalNaoImplementado,
  resumoDoEnvio,
  vereditoTelegram,
  vereditoWhatsApp,
} from '../_shared/alertChannels.ts';
import { montarItensDeRetry } from '../_shared/webhookRetryFila.ts';
import { renderAlertEmail } from '../_shared/emailTemplates.ts';
import { configDeEnvioDeEmail } from '../_shared/emailRemetente.ts';
import { montarEnvelope, dadosDeAlerta, type EventoDeWebhook } from '../_shared/webhookEvents.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { claimsDoToken } from '../_shared/auth.ts';
import {
  veioDoServidor,
  usuarioDoToken,
  destinatariosDoUsuario,
} from '../_shared/destinatarios.ts';
import {
  isTestModeActive,
  buildTestModeResponse,
  recordTestModeSuppression,
} from '../_shared/testMode.ts';

const log = createLogger('send-alert-notification');

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const rl = checkRateLimit(req, RATE_LIMITS.sensitive, 'send-alert', corsHeaders);
  if (!rl.allowed) return rl.response;

  try {
    const rawBody = await req.json();
    // Auth antes de validar o corpo: quem nao tem credencial nao precisa saber
    // a forma do contrato. Servidor (service_role) passa direto, como antes.
    const doServidor = veioDoServidor(req);
    let userIdDoToken: string | null = null;
    if (!doServidor) {
      userIdDoToken = await usuarioDoToken(req);
      if (!userIdDoToken) {
        return new Response(JSON.stringify({ success: false, error: 'unauthorized' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }
    const validation = validateInput(sendAlertNotificationSchema, rawBody, corsHeaders);
    if (!validation.success) return validation.response;
    const notification = validation.data;

    // E037: com JWT, o corpo nao escolhe destinatario. Vale o que o usuario
    // cadastrou em Notificacoes - e-mail/telefone/webhook so saem pelos
    // enderecos dele, e o Telegram pelo bot dele. Servidor (service_role)
    // continua mandando pelo corpo, que e o contrato das regras e do cron.
    // E055: o corpo pode trazer o dono do alerta (caso das regras e da saude de
    // camera, que nao tem o token do usuario). So vale quando quem chama e o
    // servidor — com JWT comum o campo e descartado e vale o dono do token.
    const userIdDoCorpo = doServidor ? (notification.userId ?? null) : null;

    if (!doServidor) {
      const userId = userIdDoToken!;
      const doUsuario = await destinatariosDoUsuario(userId);
      notification.recipients = {
        emails: doUsuario.emails,
        phones: doUsuario.phones,
        webhookUrls: doUsuario.webhookUrls,
      };
      notification.telegram = doUsuario.telegram ?? undefined;
      const canalPedidoInvalido = notification.channels.filter(
        (c) => !doUsuario.canaisLigados.includes(c)
      );
      if (canalPedidoInvalido.length === notification.channels.length) {
        log.info('Nenhum canal configurado para o usuario', {
          userId,
          canais: notification.channels,
        });
        return new Response(
          JSON.stringify({
            success: false,
            error: 'sem_canal_configurado',
            message: 'Nenhum dos canais pedidos esta ligado na sua configuracao de notificacoes.',
            canaisLigados: doUsuario.canaisLigados,
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const idempotencyKey = req.headers.get('x-idempotency-key') || notification.alertId;
    const traceId = req.headers.get('x-request-id') || undefined;

    /** Dono do chamado (JWT). Usado só para achar a credencial do Telegram no vault. */
    const userId = (await claimsDoToken(req.headers.get('Authorization')))?.sub ?? null;

    /**
     * E056 — credencial do Telegram do dono do alerta, lida do vault. Usada
     * quando o corpo não traz bot/chat id (ex.: alerta criado por rotina).
     */
    const credencialDoVault = async (
      id: string | null
    ): Promise<{ botToken: string; chatId: string } | null> => {
      if (!id) return null;
      const url = Deno.env.get('SUPABASE_URL');
      const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      if (!url || !key) return null;
      const admin = createClient(url, key, { auth: { persistSession: false } });
      const { data, error } = await admin.rpc('telegram_credential_para_envio', { p_user_id: id });
      if (error) {
        log.warn('telegram_vault_unreadable', { err: error.message });
        return null;
      }
      const linha = Array.isArray(data) ? data[0] : data;
      if (!linha?.bot_token || !linha?.chat_id) return null;
      return { botToken: linha.bot_token, chatId: linha.chat_id };
    };

    /**
     * E166 — quando o alerta nasceu. A espera do operador é o intervalo entre
     * este instante e a entrega; `null` (alerta não encontrado) grava a coluna
     * vazia em vez de zero.
     */
    let alertaCriadoEm: string | null = null;
    const carregarNascimentoDoAlerta = async (id: string | null): Promise<string | null> => {
      if (!id) return null;
      const url = Deno.env.get('SUPABASE_URL');
      const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
      if (!url || !key) return null;
      try {
        const admin = createClient(url, key, { auth: { persistSession: false } });
        const { data, error } = await admin
          .from('alerts')
          .select('created_at')
          .eq('id', id)
          .maybeSingle();
        if (error) return null;
        const criado = (data as { created_at?: string | null } | null)?.created_at ?? null;
        return criado;
      } catch {
        return null;
      }
    };

    // Short-circuit dry-run: quando modo teste está ativo para o escopo desta
    // notificação, NÃO invoca Resend/Telegram/WhatsApp/Webhook. Apenas registra
    // como suprimida para observabilidade.
    if (notification.testContext?.userId) {
      const active = await isTestModeActive(notification.testContext);
      if (active) {
        log.info('Test mode active — suppressing side-effects', {
          alertId: notification.alertId,
          channels: notification.channels,
          scope: notification.testContext,
          traceId,
        });
        await recordTestModeSuppression({
          ctx: notification.testContext,
          sourceFunction: 'send-alert-notification',
          alertId: notification.alertId,
          channels: notification.channels,
          traceId,
          payloadSummary: {
            severity: notification.severity,
            title: (notification as { title?: string }).title ?? null,
            recipientsCount: {
              emails: notification.recipients?.emails?.length ?? 0,
              phones: (notification.recipients as { phones?: string[] })?.phones?.length ?? 0,
              webhooks: (notification.recipients as { webhooks?: string[] })?.webhooks?.length ?? 0,
            },
          },
        });
        const payload = buildTestModeResponse(notification.testContext, notification.channels);
        return new Response(
          JSON.stringify({
            success: true,
            alertId: notification.alertId,
            results: Object.fromEntries(
              notification.channels.map((c) => [
                c,
                { success: true, suppressed: true, reason: 'test_mode_active' },
              ])
            ),
            cached: false,
            ...payload,
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'x-test-mode': '1' } }
        );
      }
    }

    alertaCriadoEm = await carregarNascimentoDoAlerta(notification.alertId);

    const { data: finalResult, fromCache } = await withIdempotency(idempotencyKey, async () => {
      const results: Record<
        string,
        {
          success: boolean;
          error?: string;
          signed?: boolean;
          delivered?: number;
          rejected?: number;
        }
      > = {};

      log.info('Processing alert notification', {
        alertId: notification.alertId,
        channels: notification.channels,
        severity: notification.severity,
        traceId,
      });

      // EMAIL via Resend
      if (notification.channels.includes('email')) {
        const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
        const emails = notification.recipients?.emails || [];

        if (RESEND_API_KEY && emails.length > 0) {
          try {
            const email = renderAlertEmail({
              severity: notification.severity,
              cameraName: notification.cameraName,
              type: notification.type,
              message: notification.message,
              timestamp: notification.timestamp,
              snapshotUrl: notification.snapshotUrl,
            });

            const emailResponse = await fetchWithTimeout(
              'https://api.resend.com/emails',
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${RESEND_API_KEY}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  // E058: remetente configuravel (ALERT_EMAIL_FROM), sem dominio fixo no codigo.
                  from: configDeEnvioDeEmail((k) => Deno.env.get(k)).remetente,
                  reply_to: configDeEnvioDeEmail((k) => Deno.env.get(k)).responderPara,
                  to: emails,
                  subject: email.subject,
                  html: email.html,
                  text: email.text,
                }),
              },
              DEFAULT_TIMEOUTS.external_api
            );

            log.info('Email enviado pelo template', { templateId: email.templateId });
            results.email = emailResponse.ok
              ? { success: true }
              : { success: false, error: await emailResponse.text() };
          } catch (err) {
            results.email = {
              success: false,
              error: err instanceof Error ? err.message : 'Unknown error',
            };
          }
        } else {
          results.email = { success: false, error: 'No API key or recipients' };
        }
      }

      // TELEGRAM
      if (notification.channels.includes('telegram')) {
        let telegramConfig = notification.telegram;

        // Corpo sem credencial (ex.: alerta criado por rotina, sem bot/chat no
        // payload): cai para a credencial do dono do alerta guardada no vault.
        if (!telegramConfig?.botToken || !telegramConfig?.chatId) {
          // JWT do usuario manda; sem ele (chamada do servidor) vale o dono que
          // veio no corpo. Com os dois ausentes, cai no comportamento anterior.
          const doVault = await credencialDoVault(userIdDoCorpo ?? userId);
          if (doVault) telegramConfig = { ...telegramConfig, ...doVault };
        }

        if (telegramConfig?.botToken && telegramConfig?.chatId) {
          try {
            const severityEmoji: Record<string, string> = {
              low: 'ℹ️',
              medium: '⚠️',
              high: '🔶',
              critical: '🚨',
            };

            const telegramMessage = `${severityEmoji[notification.severity]} <b>ALERTA VISÃO</b>\n\n<b>Severidade:</b> ${notification.severity.toUpperCase()}\n<b>Câmera:</b> ${notification.cameraName}\n<b>Tipo:</b> ${notification.type}\n\n<b>Mensagem:</b>\n${notification.message}\n\n<b>Data/Hora:</b> ${new Date(notification.timestamp).toLocaleString('pt-BR')}`;

            let telegramResponse;

            if (notification.snapshotUrl && notification.snapshotUrl.startsWith('http')) {
              const formData = new FormData();
              formData.append('chat_id', telegramConfig.chatId);
              formData.append('caption', telegramMessage);
              formData.append('parse_mode', 'HTML');
              formData.append('photo', notification.snapshotUrl);
              telegramResponse = await fetchWithTimeout(
                `https://api.telegram.org/bot${telegramConfig.botToken}/sendPhoto`,
                { method: 'POST', body: formData },
                DEFAULT_TIMEOUTS.webhook
              );
            } else {
              telegramResponse = await fetchWithTimeout(
                `https://api.telegram.org/bot${telegramConfig.botToken}/sendMessage`,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    chat_id: telegramConfig.chatId,
                    text: telegramMessage,
                    parse_mode: 'HTML',
                  }),
                },
                DEFAULT_TIMEOUTS.webhook
              );
            }

            const telegramResult = await telegramResponse.json();
            results.telegram = vereditoTelegram({
              status: telegramResponse.status,
              corpo: telegramResult,
            });
          } catch (err) {
            results.telegram = {
              success: false,
              error: err instanceof Error ? err.message : 'Unknown error',
            };
          }
        } else {
          results.telegram = {
            success: false,
            error: 'No Telegram bot token or chat ID configured',
          };
        }
      }

      // WHATSAPP
      // 'sms' e o valor exposto na UI (rotulo "SMS/WhatsApp"); a entrega real e por WhatsApp.
      if (notification.channels.includes('whatsapp') || notification.channels.includes('sms')) {
        const WHATSAPP_API_URL = Deno.env.get('WHATSAPP_API_URL');
        const WHATSAPP_API_KEY = Deno.env.get('WHATSAPP_API_KEY');
        const WHATSAPP_INSTANCE = Deno.env.get('WHATSAPP_INSTANCE');
        const phones = notification.recipients?.phones || [];

        if (WHATSAPP_API_URL && WHATSAPP_API_KEY && phones.length > 0) {
          try {
            const whatsappMessage = `⚠️ *ALERTA VISÃO*\n*Severidade:* ${notification.severity.toUpperCase()}\n*Câmera:* ${notification.cameraName}\n*Mensagem:* ${notification.message}`;

            // N-374: o status de cada telefone conta. Antes a resposta era
            // descartada no laco e a edge dizia `success: true` mesmo com 400
            // (numero invalido) ou instancia desconectada — o alerta critico
            // nunca chegava e ninguem sabia.
            const respostasWhatsApp: { telefone: string; status?: number; erro?: string }[] = [];
            for (const phone of phones) {
              const cleanPhone = phone.replace(/\D/g, '');
              try {
                const respostaWa = await fetchWithTimeout(
                  `${WHATSAPP_API_URL}/message/sendText/${WHATSAPP_INSTANCE}`,
                  {
                    method: 'POST',
                    headers: { apikey: WHATSAPP_API_KEY, 'Content-Type': 'application/json' },
                    body: JSON.stringify({ number: cleanPhone, text: whatsappMessage }),
                  },
                  DEFAULT_TIMEOUTS.webhook
                );
                respostasWhatsApp.push({ telefone: cleanPhone, status: respostaWa.status });
              } catch (err) {
                respostasWhatsApp.push({
                  telefone: cleanPhone,
                  erro: err instanceof Error ? err.message : 'Unknown error',
                });
              }
            }
            results.whatsapp = vereditoWhatsApp(respostasWhatsApp);
          } catch (err) {
            results.whatsapp = {
              success: false,
              error: err instanceof Error ? err.message : 'Unknown error',
            };
          }
        } else {
          results.whatsapp = { success: false, error: 'No API configuration or recipients' };
        }
      }

      // WEBHOOK
      if (notification.channels.includes('webhook')) {
        const webhookUrls = notification.recipients?.webhookUrls || [];
        if (webhookUrls.length > 0) {
          try {
            // O corpo e montado UMA vez: a assinatura cobre exatamente os bytes
            // enviados, entao ele nao pode ser remontado por URL.
            // N-185: o evento deixa de ser a string fixa `alert.created`. O
            // chamador diz qual familia esta emitindo (reconhecimento, zona,
            // status de camera, gravacao) e manda a carga em `payload`; sem
            // isso o envelope historico de alerta continua identico.
            const eventoWebhook: EventoDeWebhook = notification.event ?? 'alert.created';
            const corpoWebhook = JSON.stringify(
              montarEnvelope(
                eventoWebhook,
                notification.payload ??
                  dadosDeAlerta({
                    type: notification.type,
                    severity: notification.severity,
                    message: notification.message,
                    cameraName: notification.cameraName,
                    snapshotUrl: notification.snapshotUrl ?? null,
                  }),
                { timestamp: notification.timestamp, alertId: notification.alertId }
              )
            );

            // HMAC-SHA256 sobre `${timestamp}.${body}`, no header
            // X-VISAO-Signature, como docs/api/RELEASE_NOTES_v1.0.0.md:100-106 ja
            // documentava e nenhum chamador enviava: signWebhook estava escrito em
            // _shared/webhookHmac.ts com zero importadores.
            const segredoAssinatura = Deno.env.get('WEBHOOK_SIGNING_SECRET');
            const assinatura = segredoAssinatura
              ? await signWebhook(segredoAssinatura, corpoWebhook)
              : null;
            if (!assinatura) {
              // Sem segredo configurado o webhook continua saindo, para nao
              // derrubar quem depende dele hoje, mas isso fica visivel na
              // resposta e no log em vez de passar calado.
              log.warn('WEBHOOK_SIGNING_SECRET ausente: webhook enviado sem assinatura', {
                alertId: notification.alertId,
                traceId,
              });
            }

            // `fetchWithTimeout` resolve em 4xx/5xx — so lanca em timeout ou erro de
            // rede. Sem contar status a resposta dizia `success: true` para um 500 da
            // receptora, e tambem quando TODA a lista era descartada pelo filtro de
            // URL abaixo (nenhuma entrega aconteceu). O veredito vive em
            // `_shared/webhookOutcome.ts`, com teste.
            let entregues = 0;
            const recusadas: string[] = [];
            const naoAceitas: string[] = [];

            // N-188: cada entrega vira linha em webhook_deliveries para o
            // `getLogs` do cliente ler. Antes o laco so contava e descartava.
            const registros: RegistroDeEntrega[] = [];
            const inicioUrl = (): number => Date.now();

            for (const url of webhookUrls) {
              // Validate webhook URL — must be external http/https, not internal/metadata
              let parsedWebhookUrl: URL;
              try {
                parsedWebhookUrl = new URL(url);
              } catch {
                recusadas.push('url_invalida');
                registros.push(
                  montarRegistroDeEntrega({
                    url,
                    event: eventoWebhook,
                    status: 'refused',
                    motivo: 'url_invalida',
                    assinado: Boolean(assinatura),
                    alertId: notification.alertId,
                    traceId,
                  })
                );
                continue;
              }
              if (parsedWebhookUrl.protocol !== 'http:' && parsedWebhookUrl.protocol !== 'https:') {
                recusadas.push('protocolo_nao_http');
                registros.push(
                  montarRegistroDeEntrega({
                    url,
                    event: eventoWebhook,
                    status: 'refused',
                    motivo: 'protocolo_nao_http',
                    assinado: Boolean(assinatura),
                    alertId: notification.alertId,
                    traceId,
                  })
                );
                continue;
              }
              const wh = parsedWebhookUrl.hostname.toLowerCase();
              // Block loopback, link-local (cloud metadata), private RFC1918 ranges
              if (wh === 'localhost' || wh === '::1') {
                recusadas.push('host_local');
                registros.push(
                  montarRegistroDeEntrega({
                    url,
                    event: eventoWebhook,
                    status: 'refused',
                    motivo: 'host_local',
                    assinado: Boolean(assinatura),
                    alertId: notification.alertId,
                    traceId,
                  })
                );
                continue;
              }
              const whParts = wh.split('.');
              if (whParts.length === 4) {
                const [a, b] = [parseInt(whParts[0]), parseInt(whParts[1])];
                if (
                  a === 127 ||
                  a === 10 ||
                  (a === 169 && b === 254) ||
                  (a === 172 && b >= 16 && b <= 31) ||
                  (a === 192 && b === 168)
                ) {
                  recusadas.push('host_privado');
                  registros.push(
                    montarRegistroDeEntrega({
                      url,
                      event: eventoWebhook,
                      status: 'refused',
                      motivo: 'host_privado',
                      assinado: Boolean(assinatura),
                      alertId: notification.alertId,
                      traceId,
                    })
                  );
                  continue;
                }
              }
              const t0 = inicioUrl();
              // N-203: 5xx e timeout da receptora sao transitorios e antes
              // custavam o alerta (uma tentativa e `success: false`). O retry
              // reusa a regra unica de `_shared/retry.ts` (mesma que as edges
              // de IA usam), com orcamento de parede para nao estourar o tempo
              // da funcao. O corpo e identico em todas as tentativas, entao a
              // assinatura HMAC continua valida.
              const resposta = await fetchWithRetry(
                url,
                {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    ...(assinatura ? { 'X-VISAO-Signature': assinatura } : {}),
                  },
                  body: corpoWebhook,
                },
                { timeoutMs: DEFAULT_TIMEOUTS.webhook, totalBudgetMs: 15_000 }
              );
              const duracaoMs = Date.now() - t0;
              if (resposta.ok) entregues += 1;
              else naoAceitas.push(`http_${resposta.status}`);
              registros.push(
                montarRegistroDeEntrega({
                  url,
                  event: eventoWebhook,
                  status: resposta.ok ? 'delivered' : 'rejected_by_target',
                  httpStatus: resposta.status,
                  motivo: resposta.ok ? null : `http_${resposta.status}`,
                  assinado: Boolean(assinatura),
                  alertId: notification.alertId,
                  traceId,
                  duracaoMs,
                  latenciaAlertaS: latenciaDoAlerta(alertaCriadoEm),
                })
              );
            }

            // N-188: grava o historico. Falha de log nao derruba o envio —
            // o webhook ja saiu de fato.
            const supabaseUrl = Deno.env.get('SUPABASE_URL');
            const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
            if (supabaseUrl && serviceKey) {
              const admin = createClient(supabaseUrl, serviceKey);
              const gravacao = await gravarEntregasDeWebhook(admin, registros);
              if (gravacao.erro) {
                log.warn('Falha ao gravar historico de webhook', { erro: gravacao.erro, traceId });
              }

              // N-187: entrega que falhou por motivo transitorio entra na fila
              // e e reenviada com backoff (1m/5m/15m/1h) pela edge
              // `webhook-retry`. Antes esta falha era simplesmente descartada.
              const itensRetry = montarItensDeRetry({
                registros,
                payload: corpoWebhook,
                assinatura,
              });
              if (itensRetry.length > 0) {
                const { error: erroFila } = await admin
                  .from('webhook_retry_queue')
                  .insert(itensRetry);
                if (erroFila) {
                  log.warn('Falha ao enfileirar retry de webhook', {
                    erro: erroFila.message,
                    traceId,
                  });
                }
              }
            } else {
              log.warn('SUPABASE_SERVICE_ROLE_KEY ausente: historico de webhook nao gravado', {
                traceId,
              });
            }

            results.webhook = {
              ...vereditoDeWebhook({ entregues, naoAceitas, recusadas }),
              signed: Boolean(assinatura),
            };
            if (!results.webhook.success) {
              log.warn('Webhook nao confirmado pela receptora', {
                alertId: notification.alertId,
                traceId,
                entregues,
                naoAceitas,
                recusadas,
              });
            }
          } catch (err) {
            results.webhook = {
              success: false,
              error: err instanceof Error ? err.message : 'Unknown error',
            };
          }
        } else {
          results.webhook = { success: false, error: 'No webhook URLs configured' };
        }
      }

      // N-374: canal pedido que esta edge nao entrega (push/sound sao do app)
      // entra no resumo como `success: false`. Antes ele nem constava, o
      // `.every()` rodava sobre lista vazia e devolvia `true`: alerta que nao
      // saiu para ninguem era registrado como entregue.
      for (const canal of notification.channels) {
        if (!(canal in results)) results[canal] = canalNaoImplementado(canal);
      }
      return { results, ...resumoDoEnvio(results) };
    });

    if (fromCache) {
      log.info('Returning notification result from idempotency cache', {
        alertId: notification.alertId,
      });
    } else {
      log.info('Notification dispatch complete', { alertId: notification.alertId });
    }

    return new Response(
      JSON.stringify({
        success: finalResult.allSuccessful,
        alertId: notification.alertId,
        results: finalResult.results,
        cached: fromCache,
        timestamp: new Date().toISOString(),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    log.error('Unhandled error', { error: error instanceof Error ? error.message : 'Unknown' });
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
