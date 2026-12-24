# `compare-faces`

Compara um rosto de referência com um rosto candidato e responde similaridade; usada no reconhecimento de pessoas cadastradas.

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** sem checagem própria no código; vale a verificação de JWT da plataforma
  (`verify_jwt` padrão, sem seção em `supabase/config.toml`). A chave anônima é um JWT válido, então
  quem a tiver chama a função — a proteção efetiva é o rate limit por IP (`_shared/rateLimiter.ts`).
- **Corpo:** `{ source, target, threshold? }`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido ou validação; `429` para rate
  limit excedido; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- provedor de comparação facial (ver `docs/estado/11-CREDENCIA-PRODUCAO.md`)

## Desenvolvimento

```bash
deno check supabase/functions/compare-faces/index.ts
supabase functions serve compare-faces --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
