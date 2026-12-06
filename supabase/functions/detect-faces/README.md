# `detect-faces`

Localiza rostos em um quadro e devolve `boundingBox` + `confidence` + `anti_spoof_passed` quando o provedor suporta. Consumida pelo `FaceBackend` do front (`src/lib/vision/cameraPipelines.ts`).

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** Authorization (JWT do usuário); corpo: `{ image: string (data URL ou base64), cameraId? }`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido; `401/403` para credencial ausente ou sem permissão; `405` para método errado; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- `provedor de face (InsightFace/SiliconFlow)`

## Desenvolvimento

```bash
deno check supabase/functions/detect-faces/index.ts
supabase functions serve detect-faces --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
