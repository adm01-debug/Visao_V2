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

/**
 * Versão booleana da mesma checagem, para edges que precisam decidir o fluxo
 * (ex.: `public-api`, que responde a ping de cron sem exigir API Key) em vez
 * de recusar a requisição.
 */
export function cronSecretValido(req: Request): boolean {
  const secret = Deno.env.get('RETENTION_SECRET') ?? '';
  if (!secret) return false;
  return req.headers.get('x-cron-secret') === secret;
}
