# `detect-faces`

Localiza rostos em um quadro e devolve `boundingBox` + `confidence` + `anti_spoof_passed` quando o provedor suporta. Consumida pelo `FaceBackend` do front (`src/lib/vision/cameraPipelines.ts`).

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** sem checagem própria no código; vale a verificação de JWT da plataforma
  (`verify_jwt` padrão, sem seção em `supabase/config.toml`). A chave anônima é um JWT válido, então
  quem a tiver chama a função — a proteção efetiva é o rate limit por IP (`_shared/rateLimiter.ts`).
- **Corpo:** `{ image: string (data URL ou base64), cameraId? }`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido ou validação; `429` para rate
  limit excedido; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- provedor de detecção facial (`SILICONFLOW_API_KEY`, `OPENAI_API_KEY`)

## Desenvolvimento

```bash
deno check supabase/functions/detect-faces/index.ts
supabase functions serve detect-faces --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
