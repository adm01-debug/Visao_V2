/**
 * E115 — "analise so para logado com papel".
 *
 * `exigirUsuarioOuServico` responde "quem e voce"; esta funcao responde "voce
 * pode gastar credito de IA". Sem ela, `viewer` — o papel so-de-leitura —
 * acionava analyze-image, analyze-license-plate, detect-faces e compare-faces
 * com o mesmo token de quem opera a camera.
 *
 * Aceita `admin`, `manager` e `operator` (quem opera a vigilancia). `viewer`
 * fica de fora, e chamada interna com service_role continua passando.
 *
 * Devolve null quando pode seguir, ou uma Response pronta (401/403).
 */
import { claimsDoToken, papeisDoUsuario } from './auth.ts';

/** Papeis que podem acionar analise de imagem. */
export const PAPEIS_DA_ANALISE = ['admin', 'manager', 'operator'] as const;

export async function exigirPapelDeAnalise(
  req: Request,
  corsHeaders: HeadersInit
): Promise<Response | null> {
  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) {
    return new Response(
      JSON.stringify({ success: false, error: 'Autenticacao obrigatoria', code: 'UNAUTHORIZED' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Chamada interna (public-api e rotinas) usa a service_role no Authorization.
  const chaveServico = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (chaveServico && token === chaveServico) return null;

  const claims = await claimsDoToken(auth);
  if (!claims?.sub) {
    return new Response(
      JSON.stringify({ success: false, error: 'Autenticacao obrigatoria', code: 'UNAUTHORIZED' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  let papeis: string[] = [];
  try {
    papeis = await papeisDoUsuario(claims.sub);
  } catch {
    // Sem leitura dos papeis nao ha como liberar: nega em vez de abrir.
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Nao foi possivel conferir o seu papel',
        code: 'FORBIDDEN',
      }),
      { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  if (papeis.some((p) => (PAPEIS_DA_ANALISE as readonly string[]).includes(p))) return null;

  return new Response(
    JSON.stringify({
      success: false,
      error: 'Seu perfil nao pode acionar analise de imagem',
      code: 'FORBIDDEN',
      papeis_exigidos: PAPEIS_DA_ANALISE,
    }),
    { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  );
}
