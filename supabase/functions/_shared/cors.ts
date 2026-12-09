const ALLOWED_ORIGINS = [
  // Produção (Vercel) — sem estas origens o navegador bloqueia toda chamada de
  // edge function feita pelo site publicado (CORS devolvia a origem Lovable).
  'https://visao-v2-promo-brindes-2027.vercel.app',
  'https://visao-v2-kappa.vercel.app',
  'https://id-preview--76579cc3-ec2f-4e92-bdb3-20d12f2c763d.lovable.app',
  'https://76579cc3-ec2f-4e92-bdb3-20d12f2c763d.lovableproject.com',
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
  if (
    /^https:\/\/.*\.lovable\.app$/.test(origin) ||
    /^https:\/\/.*\.lovableproject\.com$/.test(origin) ||
    /^https:\/\/visao-v2-[a-z0-9-]+\.vercel\.app$/.test(origin)
  ) {
    return origin;
  }
  return ALLOWED_ORIGINS[0];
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
