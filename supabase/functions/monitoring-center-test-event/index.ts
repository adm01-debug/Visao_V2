/**
 * VISAO - enfileira evento de teste manual nas centrais de monitoramento.
 *
 * `enqueue_monitoring_center_event` e rotina interna (so o cron
 * monitoring-center-dispatch a chama via service_role); o botao "Enviar
 * evento de teste" da tela de administracao bate aqui por uma edge function
 * dedicada em vez de `.rpc()` direto, para que o authenticated nao precise
 * de EXECUTE na rotina interna (gates db:check:monitoring-centers e
 * db:check:definer).
 *
 * Seguranca: Bearer JWT do usuario obrigatorio; `has_role(user, 'admin')`
 * obrigatorio. O corpo e repassado como veio da tela, sem campo adicional.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import { monitoringCenterTestEventSchema } from '../_shared/adminSchemas.ts';
import { validateInput } from '../_shared/validation.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  const auth = req.headers.get('Authorization');
  if (!auth?.startsWith('Bearer ')) return json(401, { error: 'unauthorized' });

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
  const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const userClient = createClient(SUPABASE_URL, ANON, {
    global: { headers: { Authorization: auth } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) return json(401, { error: 'unauthorized' });
  const user = userData.user;

  const { data: isAdmin } = await userClient.rpc('has_role', { _user_id: user.id, _role: 'admin' });
  if (!isAdmin) return json(403, { error: 'forbidden' });

  let body: { account_id: string; event_kind: string; payload?: unknown };
  try {
    const bruto = await req.json();
    const validado = validateInput(monitoringCenterTestEventSchema, bruto, corsHeaders);
    if (!validado.success) {
      const faltouCampo =
        typeof bruto?.account_id !== 'string' || typeof bruto?.event_kind !== 'string';
      return json(400, {
        error: faltouCampo ? 'account_id_and_event_kind_required' : 'invalid_json',
      });
    }
    body = validado.data;
  } catch {
    return json(400, { error: 'invalid_json' });
  }

  const admin = createClient(SUPABASE_URL, SERVICE);
  const { data, error } = await admin.rpc('enqueue_monitoring_center_event', {
    _account_id: body.account_id,
    _event_kind: body.event_kind,
    _payload: body.payload ?? { origem: 'teste_manual' },
  });
  if (error) return json(502, { error: error.message });

  return json(200, { data });
});
