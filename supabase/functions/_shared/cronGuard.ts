/**
 * Guarda de invocação para as edges disparadas por cron/watchdog.
 *
 * Essas functions ficam com `verify_jwt = false` para permitir o disparo via
 * `pg_cron`/`net.http_post`. Sem essa checagem, qualquer cliente na internet
 * pode acioná-las, queimando crédito/cota e gerando alerta falso.
 *
 * Retrocompatível: se `RETENTION_SECRET` não estiver configurado no projeto,
 * a guarda é desligada (mesmo comportamento de `csp-anomaly-notify`) e nada
 * quebra. Com o secret configurado, só passa quem enviar `x-cron-secret`.
 */
/**
 * Resposta para quando `RETENTION_SECRET` não está configurado no projeto.
 * 503 (e não 401): o chamador está certo, falta configuração — a distinção
 * evita que o monitoramento confunda falta de secret com segredo errado.
 */
export function semSegredoConfigurado(corsHeaders: Record<string, string>): Response {
  return new Response(
    JSON.stringify({ error: 'secret_nao_configurado', detalhe: 'RETENTION_SECRET ausente' }),
    { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}

export function assertCronSecret(
  req: Request,
  corsHeaders: Record<string, string>
): Response | null {
  if (req.method === 'OPTIONS') return null;
  const secret = Deno.env.get('RETENTION_SECRET') ?? '';
  if (!secret) return null;
  if (req.headers.get('x-cron-secret') === secret) return null;
  return new Response(JSON.stringify({ error: 'unauthorized' }), {
    status: 401,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

/** Compara as duas chaves inteiras, sem parar na primeira diferença. */
function chavesIguais(recebida: string, esperada: string): boolean {
  if (!recebida || !esperada || recebida.length !== esperada.length) return false;
  let diferenca = 0;
  for (let i = 0; i < esperada.length; i++) {
    diferenca |= recebida.charCodeAt(i) ^ esperada.charCodeAt(i);
  }
  return diferenca === 0;
}

/**
 * A chamada vem de outra edge, com a service_role? Com chave `sb_secret_...` o supabase-js
 * manda so `apikey`, sem Authorization; com a chave antiga manda os dois.
 */
export function trazChaveDeServico(req: Request): boolean {
  const servico = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const portador = (req.headers.get('Authorization') ?? '').match(/^Bearer (.+)$/)?.[1] ?? '';
  return chavesIguais(portador, servico) || chavesIguais(req.headers.get('apikey') ?? '', servico);
}

/**
 * Para edge que age no sistema a partir do corpo recebido. Passa a rotina do banco, com
 * `x-cron-secret`, ou outra edge, com a service_role (`admin.functions.invoke`).
 * Ao contrário de `assertCronSecret`, segredo não configurado recusa em vez de liberar.
 */
export function assertChamadaInterna(
  req: Request,
  corsHeaders: Record<string, string>
): Response | null {
  // E063: a service_role nao depende de secret nenhum, entao e checada primeiro.
  // Sem essa ordem, um secret apagado por engano bloqueava o motor de regras
  // com 503 mesmo quando o chamador era outra edge autorizada.
  if (trazChaveDeServico(req)) return null;
  const segredo = Deno.env.get('RETENTION_SECRET') ?? '';
  if (!segredo) return semSegredoConfigurado(corsHeaders);
  if (chavesIguais(req.headers.get('x-cron-secret') ?? '', segredo)) return null;
  return new Response(JSON.stringify({ error: 'unauthorized' }), {
    status: 401,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
