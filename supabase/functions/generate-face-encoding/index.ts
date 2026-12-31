import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { getCorsHeaders } from '../_shared/cors.ts';
import { claimsDoToken, exigirUsuarioOuServico } from '../_shared/auth.ts';
import { generateFaceEncodingSchema, validateInput } from '../_shared/validation.ts';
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

const log = createLogger('generate-face-encoding');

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
    'face-encoding',
    corsHeaders,
    (r) => claimsDoToken(r.headers.get('Authorization')).then((c) => c?.sub ?? null)
  );
  if (!rl.allowed) return rl.response;

  // E115: o modo do limitador (banco ou memoria) vai na resposta, para a queda
  // para a memoria ser visivel sem depender do log da instancia.
  const cabecalhosComModo = cabecalhosDoModo(rl, corsHeaders);

  const done = log.time('face-encoding');

  try {
    const rawBody = await req.json();
    const validation = validateInput(generateFaceEncodingSchema, rawBody, corsHeaders);
    if (!validation.success) return validation.response;
    const { imageBase64, personId } = validation.data;

    const provedor = resolverProvedorDeVisao();
    if (provedorAusente(provedor)) {
      log.error(provedor.erro, { detalhe: provedor.detalhe });
      return new Response(JSON.stringify({ error: provedor.detalhe }), {
        status: 500,
        headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
      });
    }

    const systemPrompt = `You are an AI system that generates facial feature vectors for face recognition.

Analyze the face in this image and generate a normalized feature vector (embedding).

IMPORTANT:
1. Detect the primary face in the image
2. Generate a 128-dimensional feature vector representing the face
3. Values should be normalized between -1 and 1
4. The vector should be consistent for the same person across different photos

Respond ONLY with valid JSON:
{
  "success": true,
  "faceDetected": true,
  "encoding": [0.123, -0.456, ...],
  "quality": 0.85,
  "boundingBox": {"x": 10, "y": 20, "width": 30, "height": 40},
  "attributes": {
    "age": 30,
    "gender": "male" | "female",
    "glasses": false,
    "beard": false
  }
}

If no face is detected:
{
  "success": false,
  "faceDetected": false,
  "error": "No face detected in image"
}`;

    log.info('Processing face encoding', { personId: personId || 'new' });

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
              { type: 'text', text: 'Generate face encoding for this image:' },
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
            ],
          },
        ],
        response_format: { type: 'json_object' },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      log.error('AI gateway error', { status: response.status, error: errorText });
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    let result;
    try {
      result = JSON.parse(content);
    } catch {
      log.warn('Failed to parse AI response', { raw: content?.substring(0, 200) });
      result = { success: false, error: 'Failed to parse response' };
    }

    // Nao fabricar template biometrico. O codigo anterior, quando a IA nao
    // devolvia 128 floats, gerava o vetor a partir do COMPRIMENTO do base64:
    //   Math.sin(imageBase64.length * (i + 1)) * Math.cos(i * 0.1)
    // Duas pessoas diferentes com imagens de tamanho igual recebiam o MESMO
    // "encoding", e ele era gravado em registered_persons.face_encoding com
    // success: true. Isso nao e um reconhecimento ruim, e um dado inventado se
    // passando por biometria — e dado biometrico e sensivel pela LGPD (art. 11).
    //
    // Vetor invalido passa a ser falha declarada. O chamador
    // (src/hooks/useFaceDetection.ts:166) ja trata ausencia de encoding.
    if (result.success) {
      const enc = result.encoding;
      const valido =
        Array.isArray(enc) &&
        enc.length === 128 &&
        enc.every((v: unknown) => typeof v === 'number' && Number.isFinite(v));
      if (!valido) {
        log.warn('Encoding invalido descartado', {
          isArray: Array.isArray(enc),
          length: Array.isArray(enc) ? enc.length : null,
        });
        result = {
          success: false,
          error: 'encoding_invalido',
          detail:
            'O modelo nao devolveu um vetor de 128 numeros finitos. ' +
            'Nenhum encoding foi gravado: template biometrico nao e fabricado.',
        };
      }
    }

    done();
    log.info('Encoding complete', { faceDetected: result.faceDetected, quality: result.quality });

    return new Response(JSON.stringify(result), {
      headers: { ...cabecalhosComModo, 'Content-Type': 'application/json' },
    });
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
