/**
 * push-notify — entrega o alerta no celular/computador do usuário mesmo com o
 * app fechado (N-051).
 *
 * Autenticação: JWT de usuário (qualquer perfil pode testar o próprio
 * dispositivo) OU `x-cron-secret`/`service_role` para o disparo automático do
 * banco. O aviso vai para a conta de quem chama; no disparo do banco, para o dono
 * do alerta. Sem VAPID configurado responde 501 e não envia nada — a ausência de
 * chave não pode virar erro em cascata.
 *
 * A criptografia (RFC 8291 + VAPID) fica em `webpush` do deno.land; a
 * montagem do pedido é pura e testada em `_shared/webPushPayload.ts`.
 */
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { getCorsHeaders } from '../_shared/cors.ts';
import { recusaPorDono } from '../_shared/donoDoRecurso.ts';
import { createLogger } from '../_shared/logger.ts';
import {
  type AssinaturaDoBanco,
  atualizacaoDaAssinatura,
  classificarRespostaPush,
  type DadosDoAlerta,
  deveRemoverAssinatura,
  montarPedidosPush,
} from '../_shared/webPushPayload.ts';
import { cameraDesarmada, type SupabaseLike } from '../_shared/estadoDeArme.ts';

const log = createLogger('push-notify');

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';

interface CorpoEntrada {
  alert?: DadosDoAlerta;
  alertId?: string;
  userId?: string;
  dryRun?: boolean;
}

function json(body: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  });
}

serve(async (req) => {
  const cors = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Autorização: segredo de automação ou usuário autenticado. O segredo sai do
  // env quando existe; senão cai no mesmo registro que o trigger do banco usa
  // (`internal_cron_secrets`), para o disparo automático não depender de env.
  let segredo = Deno.env.get('RETENTION_SECRET') ?? '';
  if (!segredo) {
    const { data } = await admin
      .from('internal_cron_secrets')
      .select('secret')
      .eq('name', 'retention_secret')
      .maybeSingle();
    segredo = (data as { secret?: string } | null)?.secret ?? '';
  }
  const viaCron = !!segredo && req.headers.get('x-cron-secret') === segredo;
  let usuarioAutenticado: string | null = null;
  if (!viaCron) {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'unauthorized' }, 401, cors);
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return json({ error: 'unauthorized' }, 401, cors);
    usuarioAutenticado = data.user.id;
  }

  const { data: config } = await admin.from('push_vapid_config').select('public_key').maybeSingle();
  const chavePublica = (config as { public_key?: string } | null)?.public_key ?? '';
  if (!chavePublica || !VAPID_PRIVATE) {
    return json({ skipped: true, reason: 'vapid_nao_configurado' }, 501, cors);
  }

  let corpo: CorpoEntrada;
  try {
    corpo = await req.json();
  } catch {
    return json({ error: 'json_invalido' }, 400, cors);
  }

  if (usuarioAutenticado && corpo.userId && corpo.userId !== usuarioAutenticado) {
    return json({ error: 'destinatario_de_outra_conta' }, 403, cors);
  }

  let alerta = corpo.alert;
  let donoDoAlerta: string | undefined;
  if (!alerta && corpo.alertId) {
    if (usuarioAutenticado) {
      const recusa = await recusaPorDono(admin, 'alerts', corpo.alertId, usuarioAutenticado);
      if (recusa) return json({ error: recusa.error }, recusa.status, cors);
    }
    const { data } = await admin
      .from('alerts')
      .select('id, message, severity, camera_name, camera_id, created_at, user_id')
      .eq('id', corpo.alertId)
      .maybeSingle();
    alerta = (data as DadosDoAlerta | null) ?? undefined;
    donoDoAlerta = (data as { user_id?: string } | null)?.user_id;
  }
  if (!alerta?.id || !alerta.message || !alerta.severity) {
    return json({ error: 'alerta_ausente', detalhe: 'informe alert ou alertId' }, 400, cors);
  }

  const destinatario = usuarioAutenticado ?? corpo.userId ?? donoDoAlerta;
  if (!destinatario) return json({ error: 'destinatario_ausente' }, 400, cors);

  const { data: assinaturas, error: erroConsulta } = await admin
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth, user_id')
    .eq('user_id', destinatario)
    .order('criado_em', { ascending: true });
  if (erroConsulta) {
    log.error('falha ao ler assinaturas', { erro: erroConsulta.message });
    return json({ error: 'consulta_falhou', detalhe: erroConsulta.message }, 500, cors);
  }

  // E069: câmera desarmada não manda push — exceto alerta crítico, que é o
  // caso em que o operador precisa saber na hora mesmo fora do turno de arme.
  if (alerta.severity !== 'critical') {
    if (await cameraDesarmada(admin as unknown as SupabaseLike, alerta.camera_id)) {
      return json({ enviados: 0, motivo: 'camera_desarmada' }, 200, cors);
    }
  }

  const pedidos = montarPedidosPush(alerta, (assinaturas ?? []) as AssinaturaDoBanco[]);
  if (pedidos.length === 0) {
    return json({ enviados: 0, motivo: 'sem_assinaturas_ou_severidade_baixa' }, 200, cors);
  }
  if (corpo.dryRun) {
    return json({ enviados: 0, pedidos: pedidos.length, dryRun: true }, 200, cors);
  }

  // Carregado tarde e com fallback: a falta do módulo vira 503 explícito.
  let buildPushMessage:
    (typeof import('https://deno.land/x/webpush@v0.2.3/mod.ts'))['buildPushMessage'] | null;
  try {
    ({ buildPushMessage } = await import('https://deno.land/x/webpush@v0.2.3/mod.ts'));
  } catch {
    buildPushMessage = null;
  }
  if (!buildPushMessage) {
    return json({ error: 'webpush_indisponivel' }, 503, cors);
  }

  const porId = new Map(
    (assinaturas ?? []).map((a) => [(a as AssinaturaDoBanco).id, a as AssinaturaDoBanco])
  );
  const resultados: Array<{ id: string; status: number; ok: boolean; removida: boolean }> = [];

  for (const pedido of pedidos) {
    const assinatura = porId.get(pedido.assinaturaId);
    if (!assinatura) continue;
    let enviado: { body: Uint8Array; headers: Record<string, string> };
    try {
      enviado = buildPushMessage({
        subscription: {
          endpoint: assinatura.endpoint,
          keys: { p256dh: assinatura.p256dh, auth: assinatura.auth },
        },
        payload: pedido.payload,
        vapidDetails: {
          subject: Deno.env.get('VAPID_SUBJECT') ?? 'mailto:alertas@visao.app',
          publicKey: chavePublica,
          privateKey: VAPID_PRIVATE,
        },
        ttl: Number(pedido.headers.TTL),
        urgency: pedido.headers.Urgency,
      });
    } catch (e) {
      const corpoErro = e instanceof Error ? e.message : String(e);
      await admin
        .from('push_subscriptions')
        .update({
          ultimo_erro: corpoErro.slice(0, 500),
          atualizado_em: new Date().toISOString(),
        })
        .eq('id', assinatura.id);
      resultados.push({
        id: assinatura.id,
        status: 0,
        ok: false,
        removida: false,
      });
      continue;
    }

    let status = 0;
    let texto: string;
    try {
      const resposta = await fetch(assinatura.endpoint, {
        method: 'POST',
        headers: enviado.headers,
        body: enviado.body,
      });
      status = resposta.status;
      texto = status >= 300 ? await resposta.text() : '';
    } catch (e) {
      texto = e instanceof Error ? e.message : String(e);
    }

    const resultado = classificarRespostaPush(status, texto);
    const remover = deveRemoverAssinatura(resultado);
    if (remover) {
      await admin.from('push_subscriptions').delete().eq('id', assinatura.id);
    } else {
      await admin
        .from('push_subscriptions')
        .update(atualizacaoDaAssinatura(resultado))
        .eq('id', assinatura.id);
    }
    resultados.push({
      id: assinatura.id,
      status,
      ok: resultado.ok,
      removida: remover,
    });
  }

  const enviados = resultados.filter((r) => r.ok).length;
  log.info('push processado', {
    alerta: alerta.id,
    enviados,
    total: resultados.length,
  });
  return json({ enviados, falhas: resultados.length - enviados, resultados }, 200, cors);
});
