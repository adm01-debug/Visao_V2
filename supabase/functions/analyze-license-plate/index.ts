import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { claimsDoToken, exigirUsuarioOuServico } from '../_shared/auth.ts';
import { exigirPapelDeAnalise } from '../_shared/papelDaAnalise.ts';
import { analyzeLicensePlateSchema, validateInput } from '../_shared/validation.ts';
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

const log = createLogger('analyze-license-plate');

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

  const rl = await checkRateLimitPersistente(
    req,
    RATE_LIMITS.ai,
    'license-plate',
    corsHeaders,
    (r) => claimsDoToken(r.headers.get('Authorization')).then((c) => c?.sub ?? null)
  );
  if (!rl.allowed) return rl.response;

  // E115: o modo do limitador (banco ou memoria) vai na resposta, para a queda
  // para a memoria ser visivel sem depender do log da instancia.
  const cabecalhosComModo = cabecalhosDoModo(rl, corsHeaders);

  const done = log.time('plate-analysis');

  try {
    const rawBody = await req.json();
    const validation = validateInput(analyzeLicensePlateSchema, rawBody, corsHeaders);
    if (!validation.success) return validation.response;
    const { image } = validation.data;
    const traceId = req.headers.get('x-request-id') || undefined;

    const provedor = resolverProvedorDeVisao();

    if (provedorAusente(provedor)) {
      log.error(provedor.erro, { detalhe: provedor.detalhe });
      return new Response(JSON.stringify({ error: provedor.detalhe }), {
        status: 500,
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      });
    }

    log.info('Analyzing license plate', { traceId });

    const response = await fetchWithRetry(provedor.endpoint, {
      method: 'POST',
      headers: headersDoProvedor(provedor),
      body: JSON.stringify({
        model: provedor.modelo,
        messages: [
          {
            role: 'system',
            content: `Você é um sistema de reconhecimento de placas de veículos (ALPR/ANPR).
Analise a imagem fornecida e extraia a placa do veículo.

IMPORTANTE:
- Retorne APENAS um objeto JSON válido
- Formate a placa no padrão Mercosul (ABC1D23) ou antigo (ABC-1234)
- Se não conseguir identificar a placa, retorne null para o campo plate
- Identifique o tipo de veículo se possível

Formato de resposta:
{
  "plate": "ABC1D23",
  "confidence": 0.95,
  "vehicleType": "car|motorcycle|truck|bus|unknown",
  "vehicleColor": "cor do veículo",
  "notes": "observações adicionais"
}`,
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Analise esta imagem e extraia a placa do veículo. Retorne apenas o JSON.',
              },
              { type: 'image_url', image_url: { url: image } },
            ],
          },
        ],
        max_tokens: 500,
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'Payment required. Please add credits to your workspace.' }),
          { status: 402, headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' } }
        );
      }

      const errorText = await response.text();
      log.error('AI API error', { status: response.status, error: errorText });
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return new Response(JSON.stringify({ plate: null, error: 'No response from AI' }), {
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      });
    }

    try {
      const jsonStr = content.replace(/```json\n?|\n?```/g, '').trim();
      const result = JSON.parse(jsonStr);
      done();
      log.info('Plate detected', { plate: result.plate, confidence: result.confidence, traceId });
      return new Response(JSON.stringify(result), {
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      });
    } catch {
      const plateMatch =
        content.match(/[A-Z]{3}[0-9][A-Z0-9][0-9]{2}/i) || content.match(/[A-Z]{3}-?[0-9]{4}/i);

      if (plateMatch) {
        done();
        // O regex achou uma placa, mas nao houve resposta estruturada da IA com
        // o nivel de confianca. Devolver um numero inventado (era 0.8 fixo)
        // fazia uma leitura nao medida parecer tao confiavel quanto uma real.
        return new Response(
          JSON.stringify({
            plate: plateMatch[0].toUpperCase().replace('-', ''),
            confidence: null,
            confidenceSource: 'regex-fallback',
            vehicleType: 'unknown',
          }),
          { headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({ plate: null, error: 'Could not parse response' }), {
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      });
    }
  } catch (error) {
    log.error('Unhandled error', { error: error instanceof Error ? error.message : 'Unknown' });
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' } }
    );
  }
});
