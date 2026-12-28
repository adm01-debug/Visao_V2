# API Reference

Este documento é um **apontador**. A referência completa — todos os campos,
tipos, exemplos e respostas — é o contrato em `public/openapi.yaml`, que a tela
de docs do app renderiza.

| Onde                      | O que tem                                     |
| ------------------------- | --------------------------------------------- |
| `public/openapi.yaml`     | contrato completo (fonte da verdade)          |
| `docs/API_CONVENTIONS.md` | envelope, códigos de erro, paginação, `PATCH` |
| `docs/SDK.md`             | cliente TypeScript e métodos                  |
| `docs/API.md`             | índice das 90 edges e da API de banco         |
| `docs/EDGE_FUNCTIONS.md`  | índice das edges com a proteção de cada uma   |

## Endereço

- API pública (v1): `https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/public-api`
- Edge comum: `https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/<nome>`
- REST do banco (RLS): `https://pmzxbffnbenkmzpnbehb.supabase.co/rest/v1/<tabela>`

Não existe dominio proprio de API nem servidor local de API: o app e servido
pela Vercel (`vercel.json` reescreve tudo para `index.html`) e a API e a edge
`public-api` acima.

## Autenticação

`Authorization: Bearer <jwt do Supabase>`. A edge valida o token contra o GoTrue
e aplica RLS com o usuário do token. Sem token: `401 UNAUTHORIZED`.

## O que difere do que este guia dizia antes

| Este guia dizia                                 | Real                                                    |
| ----------------------------------------------- | ------------------------------------------------------- |
| `PUT /resource/:id`                             | não existe — atualização parcial é `PATCH`              |
| `PATCH /alerts/:id/acknowledge`                 | `POST /v1/alerts/{id}/acknowledge`                      |
| `GET /alerts?severity=&acknowledged=`           | `GET /v1/events?from=&to=&filter=campo:valor`           |
| `polygon` na zona                               | `points`                                                |
| `GET /recordings/:id/download`                  | `GET /v1/recordings/{id}/url?ttl=`                      |
| `start_date`/`end_date`                         | `from`/`to`                                             |
| erro solto `{ "error": "texto" }`               | `{ "error": { "code", "message", "details"? } }`        |
| rate limit por endpoint (100/200/50/30 por min) | limite por chave, com `429 RATE_LIMITED` quando estoura |

O corpo de erro, a paginação (`page`, `limit`, `filter`, `order`) e a lista de
códigos estão em `docs/API_CONVENTIONS.md`.

## Rotas da v1

`/v1/health`, `/v1/status`, `/v1/cameras`, `/v1/cameras/{id}`,
`/v1/cameras/{id}/arm`, `/v1/cameras/{id}/disarm`, `/v1/zones`,
`/v1/zones/{id}`, `/v1/people`, `/v1/people/{id}`, `/v1/alerts`,
`/v1/alerts/{id}`, `/v1/alerts/{id}/acknowledge`, `/v1/panic`,
`/v1/trigger-alert`, `/v1/events`, `/v1/events/count`, `/v1/events/summary`,
`/v1/recordings`, `/v1/recordings/{id}`, `/v1/recordings/{id}/url`,
`/v1/clips/{id}/url`, `/v1/analytics/dashboard`, `/v1/analytics/alerts`,
`/v1/analytics/recognition`, `/v1/recognition/identify`,
`/v1/recognition/compare`.

## Edge Functions

A lista completa, com método e se exige JWT, está em `docs/EDGE_FUNCTIONS.md`
(90 funções). As citadas aqui são só as de análise e notificação.
