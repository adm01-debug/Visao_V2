# 🤖 Guia de IA/ML

## Modelos Disponíveis

### Detecção Facial (face-api.js)

```typescript
import { useFaceAPI } from '@/hooks/useFaceAPI';

const { detect, recognize } = useFaceAPI();

// Detectar faces
const faces = await detect(imageElement);

// Reconhecer pessoa
const person = await recognize(faceDescriptor);
```

### Detecção de EPIs (TensorFlow.js)

```typescript
import { usePPEDetection } from '@/hooks/usePPEDetection';

const { detect } = usePPEDetection();

// Detectar equipamentos
const equipment = await detect(frame);
// Returns: { helmet: true, vest: false, gloves: true }
```

### Análise de Imagem (SiliconFlow)

Via Edge Function `analyze-image`. O provedor vem de `supabase/functions/_shared/visionProvider.ts`:
ele lê `SILICONFLOW_API_KEY`, `SILICONFLOW_BASE_URL` e `SILICONFLOW_VISION_MODEL` e chama o endpoint
`/chat/completions`, no dialeto da OpenAI. Sem a chave, a função responde `AI_PROVIDER_MISSING` em
vez de tentar outro provedor.

```typescript
const response = await supabase.functions.invoke('analyze-image', {
  body: { imageUrl: 'https://...' },
});
```

## Fluxo de Análise

1. Captura de frame do stream
2. Envio para modelo de detecção
3. Processamento de resultados
4. Avaliação de regras
5. Geração de alertas

## Configuração de Modelos

### face-api.js

```typescript
// Carregar modelos — os tres que o app usa (src/hooks/useFaceAPI.ts:109-112)
await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
await faceapi.nets.faceLandmark68Net.loadFromUri('/models');
await faceapi.nets.faceRecognitionNet.loadFromUri('/models');
```

### TensorFlow.js

```typescript
// Carregar modelo customizado
const model = await tf.loadLayersModel('/models/ppe/model.json');
```

## Performance

Não há medição de FPS ou de precisão feita com câmera real ainda. A etapa **E152** do plano é justamente
essa medição; até ela existir, este guia não deve prometer número a cliente. Os alvos abaixo são só o que
o código espera de cada modelo, não resultado observado.

| Modelo            | O que o código espera                               |
| ----------------- | --------------------------------------------------- |
| Detecção de rosto | um quadro por ciclo do `useFaceAPI`, sem valor fixo |
| Detecção de EPI   | depende do provedor de visão configurado            |
| Placa             | depende do provedor de visão configurado            |

## Otimizações

- Web Workers para processamento
- Canvas offscreen
- Batch processing
- Model caching

## Treinamento Customizado

Para treinar modelos customizados, use:

- TensorFlow/Keras
- Export para TensorFlow.js format
- Deploy em `/public/models/`
