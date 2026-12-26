// Origens que o navegador do cliente usa de fato. A primeira da lista e a
// origem devolvida quando a requisicao vem de uma origem desconhecida.
//
// Removidas em E040: os dois enderecos do Lovable, que o projeto deixou em
// 31/07, e `visao-v2-promo-brindes-2027`, que responde 302 (login da Vercel).
// O endereco oficial e `visao-v2-kappa.vercel.app` (HTTP 200, medido 26/12).
const ORIGEM_PRODUCAO = 'https://visao-v2-kappa.vercel.app';

const ALLOWED_ORIGINS = [
  ORIGEM_PRODUCAO,
  'http://localhost:5173',
  'http://localhost:4173',
  'http://localhost:3000',
  'http://localhost:8080',
];

function getAllowedOrigin(req?: Request): string {
  const origin = req?.headers?.get('origin') ?? '';
  if (ALLOWED_ORIGINS.includes(origin)) {
    return origin;
  }
  // Previa da Vercel: `visao-v2-git-<branch>-<time>.vercel.app` ou
  // `visao-v2-<hash>.vercel.app`. O `-git`/hash evita casar apelidos antigos.
  if (
    /^https:\/\/visao-v2-(git-[a-z0-9-]+|[a-z0-9]{8,})\.vercel\.app$/.test(origin) &&
    origin !== 'https://visao-v2-promo-brindes-2027.vercel.app' &&
    origin !== ORIGEM_PRODUCAO
  ) {
    return origin;
  }
  return ORIGEM_PRODUCAO;
}

export function getCorsHeaders(req?: Request): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': getAllowedOrigin(req),
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-request-id',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    Vary: 'Origin',
  };
}

/** @deprecated Use getCorsHeaders(req) for dynamic origin validation */
export const corsHeaders = getCorsHeaders();

export function handleCors(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: getCorsHeaders(req) });
  }
  return null;
}

export function addCorsHeaders(response: Response, req?: Request): Response {
  const headers = getCorsHeaders(req);
  const newHeaders = new Headers(response.headers);
  Object.entries(headers).forEach(([key, value]) => {
    newHeaders.set(key, value);
  });
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}
