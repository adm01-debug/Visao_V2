# `compare-faces`

Compara um rosto de referência com um rosto candidato e responde similaridade; usada no reconhecimento de pessoas cadastradas.

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** Authorization (JWT do usuário); corpo: `{ source, target, threshold? }`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido; `401/403` para credencial ausente ou sem permissão; `405` para método errado; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- `provedor de face`

## Desenvolvimento

```bash
deno check supabase/functions/compare-faces/index.ts
supabase functions serve compare-faces --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
