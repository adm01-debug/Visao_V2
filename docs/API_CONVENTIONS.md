# Convenções da API pública

Este documento é um **apontador**. O contrato completo, com todos os campos,
está em `public/openapi.yaml`, servido pela tela de docs do app e consumido por
`scripts/generate-api-sdk.mjs`.

- Servidor: edge `public-api` (`supabase/functions/public-api/index.ts`)
- Base: `https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/public-api`
- Autenticação: `Authorization: Bearer <jwt do Supabase>`
- SDK gerado: `src/sdk/visao-api-client.ts` (ver `docs/SDK.md`)

## Endpoints

Todas as rotas começam em `/v1`. Não há `PUT`: atualização parcial é `PATCH`.

| Recurso   | Listar               | Ler                    | Criar                 | Atualizar                | Apagar                       |
| --------- | -------------------- | ---------------------- | --------------------- | ------------------------ | ---------------------------- |
| Câmeras   | `GET /v1/cameras`    | `GET /v1/cameras/{id}` | `POST /v1/cameras`    | `PATCH /v1/cameras/{id}` | `DELETE /v1/cameras/{id}`    |
| Zonas     | `GET /v1/zones`      | —                      | `POST /v1/zones`      | `PATCH /v1/zones/{id}`   | `DELETE /v1/zones/{id}`      |
| Pessoas   | `GET /v1/people`     | `GET /v1/people/{id}`  | `POST /v1/people`     | `PATCH /v1/people/{id}`  | `DELETE /v1/people/{id}`     |
| Alertas   | `GET /v1/alerts`     | `GET /v1/alerts/{id}`  | —                     | —                        | `DELETE /v1/alerts/{id}`     |
| Gravações | `GET /v1/recordings` | —                      | `POST /v1/recordings` | —                        | `DELETE /v1/recordings/{id}` |
| Eventos   | `GET /v1/events`     | —                      | —                     | —                        | —                            |

Ações e leituras agregadas: `POST /v1/cameras/{id}/arm`,
`POST /v1/cameras/{id}/disarm`, `POST /v1/alerts/{id}/acknowledge`,
`POST /v1/panic`, `GET /v1/recordings/{id}/url`, `GET /v1/clips/{id}/url`,
`GET /v1/events/summary`, `GET /v1/events/count`, `GET /v1/analytics/*`,
`POST /v1/recognition/*`, `POST /v1/trigger-alert`, `GET /v1/health`,
`GET /v1/status`.

## Listas: paginação, filtro e ordem

`page` e `limit` paginam; `filter` aceita `campo:valor` separado por vírgula e
`order` aceita `campo.asc`/`campo.desc`. Só campos da allowlist são aceitos:
campo desconhecido, filtro mal formado ou coluna que não é `uuid` devolvem
`400 VALIDATION_ERROR` com a mensagem do motivo.

## Envelope de sucesso

Lista:

```json
{ "data": [ ... ], "meta": { "total": 128, "page": 1, "limit": 20 } }
```

Item único, criação e atualização:

```json
{ "data": { ... } }
```

Criação responde `201`; o resto, `200`.

## Envelope de erro

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "campo não filtrável: foo", "details": {} } }
```

`details` só aparece quando o servidor tem o que acrescentar. Os códigos são:

| Código             | Status típico | Quando                                           |
| ------------------ | ------------- | ------------------------------------------------ |
| `UNAUTHORIZED`     | 401           | sem token, token inválido ou expirado            |
| `FORBIDDEN`        | 403           | token válido sem permissão para o recurso        |
| `VALIDATION_ERROR` | 400           | corpo ou consulta fora do contrato               |
| `NOT_FOUND`        | 404           | recurso inexistente ou fora do escopo do usuário |
| `CONFLICT`         | 409           | `version` desatualizado na câmera                |
| `RATE_LIMITED`     | 429           | limite de requisições por chave                  |
| `INTERNAL_ERROR`   | 500           | falha não prevista                               |

## Versionamento

O prefixo `/v1` faz parte do caminho. Mudança incompatível cria `/v2`; adição de
campo opcional não muda a versão.
