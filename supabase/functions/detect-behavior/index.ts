import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { claimsDoToken, exigirUsuarioOuServico } from '../_shared/auth.ts';
import { detectBehaviorSchema, validateInput } from '../_shared/validation.ts';
import {
  RATE_LIMITS,
  cabecalhosDoModo,
  checkRateLimitPersistente,
} from '../_shared/rateLimiter.ts';
import { createLogger } from '../_shared/logger.ts';
import { fetchWithRetry } from '../_shared/retry.ts';
import {
  resolverProvedorDeVisao,
  provedorAusente,
  headersDoProvedor,
} from '../_shared/visionProvider.ts';

const log = createLogger('detect-behavior');

const BEHAVIOR_PROMPT = `You are an advanced AI behavioral analyst for workplace surveillance systems. 
Analyze the provided image(s) and detect behavioral patterns that impact productivity and compliance.

Detect the following behavioral patterns:

1. **Excessive Conversations**: Groups of 2+ people standing and talking for what appears to be non-work related interaction.
2. **Cell Phone Usage**: People looking at or holding mobile phones/devices during work hours.
3. **Prolonged Absences**: Empty workstations that should be occupied.
4. **Additional Patterns**:
   - Distracted behavior
   - Sleeping/drowsiness
   - Unauthorized break times
   - Crowding in non-work areas

Respond ONLY with valid JSON:
{
  "people_count": number,
  "behavioral_patterns": [
    {
      "pattern_type": "excessive_conversation" | "cell_phone_usage" | "prolonged_absence" | "distraction" | "drowsiness" | "unauthorized_break" | "crowding",
      "confidence": number,
      "severity": "low" | "medium" | "high" | "critical",
      "people_involved": number,
      "estimated_duration_minutes": number,
      "location": string,
      "description": string,
      "recommendation": string
    }
  ],
  "productivity_score": number,
  "zone_analysis": {
    "productive_zones_occupied": number,
    "idle_zones_occupied": number,
    "empty_workstations": number
  },
  "alerts": [
    {
      "type": "conversation" | "phone" | "absence" | "behavior",
      "severity": "low" | "medium" | "high" | "critical",
      "message": string,
      "action_required": boolean
    }
  ],
  "summary": string,
  "recommendations": [string]
}`;

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const semAuth = await exigirUsuarioOuServico(req, corsHeaders);
  if (semAuth) return semAuth;

  const rl = await checkRateLimitPersistente(
    req,
    RATE_LIMITS.ai,
    'detect-behavior',
    corsHeaders,
    (r) => claimsDoToken(r.headers.get('Authorization')).then((c) => c?.sub ?? null)
  );
  if (!rl.allowed) return rl.response;

  // E115: o modo do limitador (banco ou memoria) vai na resposta, para a queda
  // para a memoria ser visivel sem depender do log da instancia.
  const cabecalhosComModo = cabecalhosDoModo(rl, corsHeaders);

  const done = log.time('behavior-analysis');

  try {
    const rawBody = await req.json();
    const validation = validateInput(detectBehaviorSchema, rawBody, corsHeaders);
    if (!validation.success) return validation.response;
    const { imageUrl, imageBase64, cameraId, cameraName } = validation.data;
    const traceId = req.headers.get('x-request-id') || undefined;

    const provedor = resolverProvedorDeVisao();
    if (provedorAusente(provedor)) {
      log.error(provedor.erro, { detalhe: provedor.detalhe });
      return new Response(JSON.stringify({ error: provedor.detalhe }), {
        status: 500,
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      });
    }

    const imageContent = imageBase64
      ? { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
      : { type: 'image_url', image_url: { url: imageUrl } };

    log.info('Starting behavior analysis', { cameraId, cameraName, traceId });

    const response = await fetchWithRetry(provedor.endpoint, {
      method: 'POST',
      headers: headersDoProvedor(provedor),
      body: JSON.stringify({
        model: provedor.modelo,
        messages: [
          { role: 'system', content: BEHAVIOR_PROMPT },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Analyze this surveillance camera image for behavioral patterns. Camera: ${cameraName || 'Unknown'}. Timestamp: ${new Date().toISOString()}`,
              },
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
          JSON.stringify({ error: 'AI credits exhausted. Please add credits.' }),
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
      log.warn('Failed to parse AI response', { raw: content?.substring(0, 200) });
      analysis = { summary: content, raw: true };
    }

    done();
    log.info('Analysis completed', { patterns: analysis.behavioral_patterns?.length || 0 });

    return new Response(
      JSON.stringify({
        success: true,
        analysis,
        cameraId,
        cameraName,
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
      }),
      {
        status: 500,
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      }
    );
  }
});
