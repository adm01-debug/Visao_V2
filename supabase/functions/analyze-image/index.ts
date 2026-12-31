import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { claimsDoToken, exigirUsuarioOuServico } from '../_shared/auth.ts';
import { exigirPapelDeAnalise } from '../_shared/papelDaAnalise.ts';
import { analyzeImageSchema, validateInput } from '../_shared/validation.ts';
import {
  RATE_LIMITS,
  cabecalhosDoModo,
  checkRateLimitPersistente,
} from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';
import { fetchWithRetry } from '../_shared/retry.ts';
import { sanitizeDetections } from '../_shared/detectionGeometry.ts';
import {
  resolverProvedorDeVisao,
  provedorAusente,
  headersDoProvedor,
} from '../_shared/visionProvider.ts';

const log = createLogger('analyze-image');

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const semAuth = await exigirUsuarioOuServico(req, corsHeaders);
  if (semAuth) return semAuth;

  // E115: logado nao basta — `viewer` nao aciona analise de imagem.
  const semPapel = await exigirPapelDeAnalise(req, corsHeaders);
  if (semPapel) return semPapel;

  // Rate limit
  const rl = await checkRateLimitPersistente(
    req,
    RATE_LIMITS.ai,
    'analyze-image',
    corsHeaders,
    (r) => claimsDoToken(r.headers.get('Authorization')).then((c) => c?.sub ?? null)
  );
  if (!rl.allowed) return rl.response;

  // E115: o modo do limitador (banco ou memoria) vai na resposta, para a queda
  // para a memoria ser visivel sem depender do log da instancia.
  const cabecalhosComModo = cabecalhosDoModo(rl, corsHeaders);

  const done = log.time('analysis');

  try {
    const rawBody = await req.json();
    const validation = validateInput(analyzeImageSchema, rawBody, corsHeaders);
    if (!validation.success) return validation.response;
    const { imageUrl, imageBase64, prompt } = validation.data;
    const analysisType = validation.data.analysisType ?? 'security';
    const traceId = req.headers.get('x-request-id') || undefined;

    const provedor = resolverProvedorDeVisao();
    if (provedorAusente(provedor)) {
      log.error(provedor.erro, { detalhe: provedor.detalhe });
      return new Response(
        JSON.stringify({ success: false, error: provedor.detalhe, code: 'AI_PROVIDER_MISSING' }),
        {
          status: 503,
          headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
        }
      );
    }

    const imageContent = imageBase64
      ? { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
      : { type: 'image_url', image_url: { url: imageUrl } };

    const systemPrompts: Record<string, string> = {
      security: `You are an AI security analyst for surveillance systems. Analyze the image and detect:
- People count and their positions
- Suspicious behaviors (loitering, running, fighting)
- Unauthorized access or restricted area violations
- Safety hazards (no PPE, dangerous situations)
- Objects of interest (bags left unattended, vehicles, weapons)

The bounding_box field holds coordinates normalized to 0..1 relative to the image (0,0 = top left;
width and height as fractions of the image). Omit the field when you cannot estimate it.

Respond in JSON format:
{
  "people_count": number,
  "detections": [
    {
      "type": "person" | "vehicle" | "object" | "behavior",
      "label": string,
      "confidence": number (0-1),
      "severity": "low" | "medium" | "high" | "critical",
      "description": string,
      "position": { "area": string },
      "bounding_box": { "x": number, "y": number, "width": number, "height": number }
    }
  ],
  "alerts": [
    {
      "type": "security" | "safety" | "operations" | "access",
      "severity": "low" | "medium" | "high" | "critical",
      "message": string,
      "recommendation": string
    }
  ],
  "summary": string
}`,

      productivity: `You are an AI workplace analyst. Analyze the image for productivity metrics:
- Number of people working/idle
- Workstation occupancy
- Movement patterns
- Equipment usage

Respond in JSON format:
{
  "people_count": number,
  "working_count": number,
  "idle_count": number,
  "occupancy_rate": number (0-100),
  "observations": [string],
  "summary": string
}`,

      safety: `You are an AI safety inspector. Analyze the image for safety compliance:
- PPE compliance (helmets, vests, gloves, goggles)
- Hazardous conditions
- Emergency exit accessibility
- Equipment safety

Respond in JSON format:
{
  "people_count": number,
  "ppe_compliance": {
    "compliant": number,
    "non_compliant": number,
    "missing_items": [string]
  },
  "hazards": [
    {
      "type": string,
      "severity": "low" | "medium" | "high" | "critical",
      "description": string,
      "location": string
    }
  ],
  "summary": string
}`,
    };

    const systemPrompt = prompt
      ? `${systemPrompts.safety}\n\nInstrucao adicional do chamador:\n${prompt}`
      : (systemPrompts[analysisType] ?? systemPrompts.security);

    log.info('Starting analysis', { analysisType, traceId });

    const response = await fetchWithRetry(provedor.endpoint, {
      method: 'POST',
      headers: headersDoProvedor(provedor),
      body: JSON.stringify({
        model: provedor.modelo,
        messages: [
          { role: 'system', content: systemPrompt },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Analyze this surveillance camera image:' },
              imageContent,
            ],
          },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      log.error('AI gateway error', { status: response.status, error: errorText });

      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          {
            status: 429,
            headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits exhausted. Please add credits to continue.' }),
          {
            status: 402,
            headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
          }
        );
      }

      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    let analysis;
    try {
      analysis = JSON.parse(content);
    } catch {
      log.warn('Failed to parse AI response as JSON', { raw: content?.substring(0, 200) });
      analysis = { summary: content, raw: true };
    }

    // Caixa normalizada 0..1 ou descartada: o avaliador de regras com zona usa
    // `bounding_box` para provar que o objeto estava dentro do perimetro.
    if (analysis && Array.isArray(analysis.detections)) {
      analysis.detections = sanitizeDetections(analysis.detections);
    }

    done();
    log.info('Analysis completed', { analysisType, peopleCount: analysis.people_count, traceId });

    return new Response(
      JSON.stringify({
        success: true,
        analysisType,
        analysis,
        timestamp: new Date().toISOString(),
      }),
      {
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    log.error('Unhandled error', { error: error instanceof Error ? error.message : 'Unknown' });
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        code: 'ANALYZE_IMAGE_FAILED',
      }),
      {
        status: 500,
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      }
    );
  }
});
