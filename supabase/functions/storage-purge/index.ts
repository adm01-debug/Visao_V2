/**
 * VISAO - Drena `storage_purge_queue` pela Storage API.
 *
 * Por que existe: o Supabase instala um trigger em `storage.objects` que
 * recusa qualquer DELETE direto ("Direct deletion from storage tables is not
 * allowed"). A retencao de video vinha tentando esse caminho e falhava todo
 * dia desde 2026-12-08, derrubando a transacao e deixando o bucket crescer.
 *
 * Chamada por `pg_cron` (`storage-purge-dispatch`, a cada 10 minutos) e
 * protegida por `x-cron-secret` (guard de `_shared/cronGuard.ts`).
 *
 * Idempotente: cada objeto sai por `remove()`, que nao erra quando o arquivo
 * ja nao existe; a linha da fila termina em `done` ou `failed` com o motivo.
 */
import { serve } from 'https://deno.land/std@0.190.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getCorsHeaders } from '../_shared/cors.ts';
import { createLogger } from '../_shared/logger.ts';
import { assertCronSecret } from '../_shared/cronGuard.ts';

const log = createLogger('storage-purge');

const BATCH = 50;

interface FilaRow {
  id: string;
  bucket_id: string;
  object_path: string;
  tentativas: number;
}

serve(async (req: Request): Promise<Response> => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const denied = assertCronSecret(req, corsHeaders);
  if (denied) return denied;

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: lote, error: claimErr } = await admin.rpc('claim_storage_purge_batch', {
      p_limit: BATCH,
    });
    if (claimErr) {
      log.error('Falha ao reivindicar lote', { error: claimErr.message });
      return new Response(JSON.stringify({ error: claimErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const linhas = (lote ?? []) as FilaRow[];
    let removidos = 0;
    let falhas = 0;

    for (const row of linhas) {
      const { error: rmErr } = await admin.storage.from(row.bucket_id).remove([row.object_path]);
      const ok = !rmErr;
      if (ok) removidos += 1;
      else falhas += 1;

      const { error: updErr } = await admin
        .from('storage_purge_queue')
        .update({
          status: ok ? 'done' : 'failed',
          erro: rmErr ? rmErr.message.slice(0, 500) : null,
          processado_em: new Date().toISOString(),
        })
        .eq('id', row.id);
      if (updErr) log.warn('Falha ao fechar linha da fila', { id: row.id, error: updErr.message });
    }

    log.info('Purga concluida', { reivindicados: linhas.length, removidos, falhas });

    return new Response(
      JSON.stringify({ success: true, claimed: linhas.length, removed: removidos, failed: falhas }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    log.error('Erro nao tratado na purga', {
      error: err instanceof Error ? err.message : String(err),
    });
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
