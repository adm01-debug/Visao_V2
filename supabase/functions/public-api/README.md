# `public-api`

Endpoints HTTP para integração externa (consulta de câmeras, alertas e status) com autenticação por chave de API.

## Contrato

- **Método:** `GET/POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** `Authorization: Bearer <chave>` — obrigatório; sem o cabeçalho responde `401 UNAUTHORIZED`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido; `401/403` para credencial ausente ou sem permissão; `405` para método errado; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- chave de API gerada no painel de integrações.

## Desenvolvimento

```bash
deno check supabase/functions/public-api/index.ts
supabase functions serve public-api --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
