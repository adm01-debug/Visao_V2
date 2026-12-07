# `process-frame`

Recebe um quadro capturado por uma câmera, grava o evento e dispara as regras de análise (comportamento, zona, perímetro). É o ponto onde o pipeline de visão do front encosta no backend.

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** `Authorization` com JWT de usuário real (`auth.getUser()`) **e** vínculo em `organization_members` com a organização do corpo; sem isso responde `401`/`403`. corpo: `{ cameraId, frame, capturedAt }`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido; `401/403` para credencial ausente ou sem permissão; `405` para método errado; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- `provedor de visão por IA`

## Desenvolvimento

```bash
deno check supabase/functions/process-frame/index.ts
supabase functions serve process-frame --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
