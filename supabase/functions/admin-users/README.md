# `admin-users`

Lista, cria e altera papéis de usuários. Exige papel `admin`; toda escrita passa por validação de entrada e rate limit.

`{ action: 'invite', email, full_name?, role }` cria a conta e devolve `{ user_id, link }`. O link vale por 1 hora e um uso; vai na tela do administrador, nunca no log. Não há envio de e-mail.

`{ action: 'new_link', user_id }` devolve outro `{ user_id, link }` para conta convidada que ainda não criou a senha (`convite_pendente` na lista). Não muda o papel; quem já criou a senha recebe 409.

`{ action: 'unblock', user_id }` reativa a conta que a própria pessoa desativou em Meu Perfil (`bloqueada` na lista). Conta já ativa recebe 409.

## Contrato

- **Método:** `POST` (CORS tratado por `_shared/cors.ts`).
- **Autenticação:** Authorization (JWT com papel `admin`); corpo: `{ action, userId?, role?, ... }`.
- **Resposta:** `200` com JSON no sucesso; `400` para corpo inválido; `401/403` para credencial ausente ou sem permissão; `405` para método errado; `500` com mensagem genérica (o detalhe fica no log).

## Segredos

- Nenhum segredo próprio (usa `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` injetados pelo runtime).

## Desenvolvimento

```bash
deno check supabase/functions/admin-users/index.ts
supabase functions serve admin-users --env-file supabase/.env.local
```

Os utilitários compartilhados (CORS, validação, rate limit, logger, retry) ficam em `supabase/functions/_shared/`.
