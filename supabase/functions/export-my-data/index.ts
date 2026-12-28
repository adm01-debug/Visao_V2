/**
 * Recurso desligado. Ninguém baixa cópia dos dados pela tela: por decisão do dono, nenhuma
 * informação sai do sistema. A função continua no ar só para responder isso a quem ainda chamar,
 * por exemplo uma aba aberta antes da mudança. Não lê o banco nem o armazenamento.
 *
 * Pedido de acesso aos próprios dados (LGPD, art. 18): com o administrador do sistema.
 */
import { getCorsHeaders } from '../_shared/cors.ts';

Deno.serve((req) => {
  const headers = { ...getCorsHeaders(req), 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  return new Response(
    JSON.stringify({
      error: 'Este recurso foi desligado. Fale com o administrador do sistema.',
      code: 'recurso_desligado',
    }),
    { status: 410, headers }
  );
});
