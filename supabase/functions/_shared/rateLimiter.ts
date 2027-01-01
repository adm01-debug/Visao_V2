/**
 * Rate limiter for Edge Functions.
 *
 * Dois modos, o mesmo contrato:
 *
 * 1. `checkRateLimit` — contador em memoria, por IP. Continua existindo para as
 *    30 edges que nao precisam de mais que isso, e e o modo de volta quando a
 *    funcao do banco nao esta disponivel.
 * 2. `checkRateLimitPersistente` (E035) — contador no banco, por **usuario**.
 *    O Map em memoria zera toda vez que o Deno sobe uma instancia nova: era
 *    por isso que o limite de 10 por minuto da IA nao valia de verdade. Agora
 *    a janela vive em `public.rate_limit_hits` e vale para qualquer instancia.
 *
 * O modo persistente cai para o modo em memoria quando:
 * - a migration ainda nao foi aplicada (funcao ausente ou erro do Postgres), ou
 * - nao ha como saber quem e o usuario e nao veio header de IP.
 * A queda nunca derruba a edge — se o banco nao responde, a chamada passa pelo
 * contador em memoria. Mas nao fica escondida (E115): todo resultado carrega
 * `modo`, `estadoDoLimitePersistente()` diz ha quanto tempo a instancia esta em
 * memoria e quantas quedas houve, e `cabecalhosDoModo()` poe isso na resposta.
 */

import { createClient } from 'npm:@supabase/supabase-js@2';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Cleanup expired entries every 60s
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (now > entry.resetAt) store.delete(key);
  }
}, 60_000);

export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  /** AI-heavy endpoints (analyze-image, detect-behavior, etc.) */
  ai: { maxRequests: 10, windowMs: 60_000 } as RateLimitConfig,
  /** Detecção de rosto no vídeo: a tela chama a cada 3 s (20 por minuto). */
  rostoAoVivo: { maxRequests: 30, windowMs: 60_000 } as RateLimitConfig,
  /** Standard CRUD / read endpoints */
  standard: { maxRequests: 60, windowMs: 60_000 } as RateLimitConfig,
  /** Sensitive endpoints (admin-users, send notifications) */
  sensitive: { maxRequests: 20, windowMs: 60_000 } as RateLimitConfig,
} as const;

function getClientKey(req: Request, prefix: string): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() ?? 'unknown';
  return `${prefix}:${ip}`;
}

export function checkRateLimit(
  req: Request,
  config: RateLimitConfig,
  prefix: string,
  corsHeaders: Record<string, string>
): { allowed: true; remaining: number; resetAt: number } | { allowed: false; response: Response } {
  const key = getClientKey(req, prefix);
  const now = Date.now();
  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    const resetAt = now + config.windowMs;
    store.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: config.maxRequests - 1, resetAt };
  }

  entry.count++;
  if (entry.count > config.maxRequests) {
    const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
    return {
      allowed: false,
      response: new Response(
        JSON.stringify({
          error: 'Too many requests',
          retryAfterSeconds: retryAfter,
        }),
        {
          status: 429,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
            'Retry-After': String(retryAfter),
          },
        }
      ),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, config.maxRequests - entry.count),
    resetAt: entry.resetAt,
  };
}

// ---------------------------------------------------------------------------
// E035: contador persistente, por usuario
// ---------------------------------------------------------------------------

/** Nome dos prefixos que passam pelo contador do banco (as 6 edges de IA + 2 de aviso). */
export const PREFIXOS_PERSISTENTES = [
  'analyze-image',
  'compare-faces',
  'detect-faces',
  'detect-behavior',
  'analyze-license-plate',
  'generate-face-encoding',
  'send-alert',
  'send-telegram',
] as const;

export type ResultadoDoLimite =
  | { allowed: true; remaining: number; resetAt: number; modo: 'banco' | 'memoria' | 'interna' }
  | { allowed: false; response: Response; modo: 'banco' | 'memoria' };

/**
 * Chave do contador. Usuario logado manda: o limite e da pessoa, e nao do
 * endereco de IP da rede dela (escritorio inteiro atras de um NAT dividia
 * os 10 por minuto com um usuario so).
 *
 * O sub do JWT vem conferido por `claimsDoToken` antes daqui; quando ela falha
 * (edge de servico, cron) caimos para o IP, que e o unico identificador que
 * sobrou.
 */
export async function chaveDoLimite(
  req: Request,
  prefixo: string,
  buscarSub?: (req: Request) => Promise<string | null>
): Promise<string> {
  if (buscarSub) {
    try {
      const sub = await buscarSub(req);
      if (sub) return `${prefixo}:u:${sub}`;
    } catch {
      // cai para o IP
    }
  }
  return getClientKey(req, prefixo);
}

function clienteServico() {
  const url = Deno.env.get('SUPABASE_URL');
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !chave) return null;
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Função nossa chamando outra, com a chave de serviço (hoje, `public-api` chama `compare-faces`).
 * Não tem pessoa: contada aqui, todas dividiriam uma conta só. O limite dela é o de quem chamou.
 */
function chamadaInterna(req: Request): boolean {
  const chave = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  return Boolean(chave) && req.headers.get('Authorization') === `Bearer ${chave}`;
}

const AVISO_DE_QUEDA = 'rate_limit_persistente_indisponivel';

// Depois de uma queda a proxima tentativa espera este tempo. Sem isso cada
// requisicao paga um round-trip que ja se sabe que falha. Curto de proposito:
// com 60s, uma instancia que fica de pe horas depois de a migration entrar
// continuaria sem limite. 5s e o mesmo ritmo do resto do sistema.
const ESPERA_APOS_QUEDA_MS = 5_000;
let proximaTentativaNoBanco = 0;

// E115: quanto tempo a instancia esta em modo memoria. Medido em 31/12, a
// funcao `consume_rate_limit` NAO existe em producao: toda edge de IA roda
// aqui, com o limite por instancia do Deno em vez de por usuario. O contador
// abaixo e o que permite enxergar isso — vai no cabecalho das respostas e em
// `/platform-health`.
const estadoDoModo = { desde: 0, quedas: 0 };

export function estadoDoLimitePersistente(): {
  modo: 'banco' | 'memoria';
  desde: string | null;
  quedas: number;
} {
  const memoria = estadoDoModo.desde > 0;
  return {
    modo: memoria ? 'memoria' : 'banco',
    desde: memoria ? new Date(estadoDoModo.desde).toISOString() : null,
    quedas: estadoDoModo.quedas,
  };
}

/** Cabecalho que torna a queda visivel em cada resposta das edges de IA. */
export const CABECALHO_DO_MODO = 'x-ratelimit-modo';

/** Monta os cabecalhos da resposta ja com o modo do limitador. */
export function cabecalhosDoModo(
  resultado: ResultadoDoLimite,
  corsHeaders: Record<string, string>
): Record<string, string> {
  const cabecalhos: Record<string, string> = {
    ...corsHeaders,
    [CABECALHO_DO_MODO]: resultado.modo,
  };
  if (resultado.modo === 'memoria' && estadoDoModo.desde > 0) {
    cabecalhos['x-ratelimit-modo-desde'] = new Date(estadoDoModo.desde).toISOString();
  }
  return cabecalhos;
}

function anotarQueda(): null {
  if (estadoDoModo.desde === 0) estadoDoModo.desde = Date.now();
  estadoDoModo.quedas++;
  return null;
}

function anotarBanco(): true {
  estadoDoModo.desde = 0;
  return true;
}

/**
 * Consome 1 do limite no banco. `null` significa "o banco nao respondeu" —
 * o chamador decide cair para a memoria.
 */
async function consumirNoBanco(chave: string, config: RateLimitConfig): Promise<boolean | null> {
  const supabase = clienteServico();
  // Sem o cliente nao ha como consultar o banco: a instancia fica em memoria.
  if (!supabase) return anotarQueda();
  // Instancia que ja caiu so tenta de novo a cada ESPERA_APOS_QUEDA_MS. A
  // primeira tentativa sempre acontece: o limite tem de valer quando o banco esta.
  if (proximaTentativaNoBanco > Date.now()) return anotarQueda();
  try {
    const { data, error } = await supabase.rpc('consume_rate_limit', {
      p_chave: chave,
      p_limite: config.maxRequests,
      p_janela_segundos: Math.max(1, Math.round(config.windowMs / 1000)),
    });
    if (error) {
      // PGRST202 = funcao nao encontrada (migration nao aplicada).
      if (error.code !== 'PGRST202') {
        console.warn(AVISO_DE_QUEDA, error.code ?? error.message);
      }
      proximaTentativaNoBanco = Date.now() + ESPERA_APOS_QUEDA_MS;
      return anotarQueda();
    }
    proximaTentativaNoBanco = 0;
    return anotarBanco() && data === true;
  } catch (erro) {
    console.warn(AVISO_DE_QUEDA, erro instanceof Error ? erro.message : String(erro));
    proximaTentativaNoBanco = Date.now() + ESPERA_APOS_QUEDA_MS;
    return anotarQueda();
  }
}

/**
 * Mesmo contrato de `checkRateLimit`, mas com a janela no banco e a chave por
 * usuario. Use nas 6 edges de IA e nos 2 envios de aviso.
 */
export async function checkRateLimitPersistente(
  req: Request,
  config: RateLimitConfig,
  prefixo: string,
  corsHeaders: Record<string, string>,
  buscarSub?: (req: Request) => Promise<string | null>
): Promise<ResultadoDoLimite> {
  if (chamadaInterna(req)) {
    return {
      allowed: true,
      remaining: config.maxRequests,
      resetAt: Date.now() + config.windowMs,
      modo: 'interna',
    };
  }
  const chave = await chaveDoLimite(req, prefixo, buscarSub);
  const permitido = await consumirNoBanco(chave, config);

  if (permitido === null) {
    const emMemoria = checkRateLimit(req, config, prefixo, corsHeaders);
    return { ...emMemoria, modo: 'memoria' };
  }

  const janela = Math.max(1, Math.round(config.windowMs / 1000));
  const agora = Date.now();
  const resetAt = (Math.floor(agora / (janela * 1000)) + 1) * janela * 1000;

  if (!permitido) {
    const retryAfter = Math.max(1, Math.ceil((resetAt - agora) / 1000));
    return {
      allowed: false,
      modo: 'banco',
      response: new Response(
        JSON.stringify({ error: 'Too many requests', retryAfterSeconds: retryAfter }),
        {
          status: 429,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
            'Retry-After': String(retryAfter),
          },
        }
      ),
    };
  }

  return { allowed: true, remaining: config.maxRequests - 1, resetAt, modo: 'banco' };
}
