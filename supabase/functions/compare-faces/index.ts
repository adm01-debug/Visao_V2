import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { claimsDoToken, exigirUsuarioOuServico } from '../_shared/auth.ts';
import { exigirPapelDeAnalise } from '../_shared/papelDaAnalise.ts';
import { compareFacesSchema, validateInput } from '../_shared/validation.ts';
import {
  RATE_LIMITS,
  cabecalhosDoModo,
  checkRateLimitPersistente,
} from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';
import { fetchWithTimeout, DEFAULT_TIMEOUTS } from '../_shared/timeout.ts';
import {
  resolverProvedorDeVisao,
  provedorAusente,
  headersDoProvedor,
} from '../_shared/visionProvider.ts';

const log = createLogger('compare-faces');

const SYSTEM_PROMPT = `You are an AI face recognition specialist. 
Compare the two provided faces and determine if they belong to the same person.
Respond ONLY with valid JSON:
{
  "matched": boolean,
  "similarity": number (0-1),
  "confidence": number (0-100),
  "details": string
}`;

interface CompareResult {
  matched: boolean;
  similarity: number;
  confidence: number;
}

interface CompareFacesResponse {
  success: boolean;
  result?: CompareResult;
  processingTime: number;
  error?: string;
}

const compareFaces = async (
  sourceImage: string,
  targetImage: string,
  threshold: number
): Promise<CompareFacesResponse> => {
  const start = Date.now();
  try {
    const provedor = resolverProvedorDeVisao();
    if (provedorAusente(provedor)) throw new Error(provedor.detalhe);

    const response = await fetchWithTimeout(
      provedor.endpoint,
      {
        method: 'POST',
        headers: headersDoProvedor(provedor),
        body: JSON.stringify({
          model: provedor.modelo,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            {
              role: 'user',
              content: [
                { type: 'text', text: 'Compare these two faces:' },
                {
                  type: 'image_url',
                  image_url: {
                    url: sourceImage.startsWith('http')
                      ? sourceImage
                      : `data:image/jpeg;base64,${sourceImage}`,
                  },
                },
                {
                  type: 'image_url',
                  image_url: {
                    url: targetImage.startsWith('http')
                      ? targetImage
                      : `data:image/jpeg;base64,${targetImage}`,
                  },
                },
              ],
            },
          ],
          response_format: { type: 'json_object' },
        }),
      },
      DEFAULT_TIMEOUTS.llm
    );

    if (!response.ok) throw new Error(`AI gateway error: ${response.status}`);
    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);

    return {
      success: true,
      result: {
        matched: result.matched || result.similarity >= threshold,
        similarity: result.similarity,
        confidence: result.confidence,
      },
      processingTime: Date.now() - start,
    };
  } catch (e) {
    log.error('AI Comparison failed', { error: e instanceof Error ? e.message : 'Error' });
    return {
      success: false,
      processingTime: Date.now() - start,
      error: e instanceof Error ? e.message : 'Error',
    };
  }
};

serve(async (req: Request) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  const semAuth = await exigirUsuarioOuServico(req, corsHeaders);
  if (semAuth) return semAuth;

  // E115: logado nao basta — `viewer` nao aciona analise de imagem.
  const semPapel = await exigirPapelDeAnalise(req, corsHeaders);
  if (semPapel) return semPapel;

  const rl = await checkRateLimitPersistente(
    req,
    RATE_LIMITS.ai,
    'compare-faces',
    corsHeaders,
    (r) => claimsDoToken(r.headers.get('Authorization')).then((c) => c?.sub ?? null)
  );
  if (!rl.allowed) return rl.response;

  // E115: o modo do limitador (banco ou memoria) vai na resposta, para a queda
  // para a memoria ser visivel sem depender do log da instancia.
  const cabecalhosComModo = cabecalhosDoModo(rl, corsHeaders);

  try {
    const rawBody = await req.json();
    const validation = validateInput(compareFacesSchema, rawBody, corsHeaders);
    if (!validation.success) return validation.response;
    const { sourceImage, targetImage, threshold } = validation.data;
    const traceId = req.headers.get('x-request-id') || undefined;

    log.info('Comparing faces', { threshold, traceId });
    const result = await compareFaces(sourceImage, targetImage, threshold);
    log.info('Comparison complete', {
      matched: result.result?.matched,
      similarity: result.result?.similarity,
      traceId,
    });

    return new Response(JSON.stringify(result), {
      headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      status: result.success ? 200 : 400,
    });
  } catch (e) {
    log.error('Unhandled error', { error: e instanceof Error ? e.message : 'Unknown' });
    return new Response(JSON.stringify({ success: false, error: 'Internal error' }), {
      headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
