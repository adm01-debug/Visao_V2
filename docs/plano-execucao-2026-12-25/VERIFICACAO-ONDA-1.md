# Onda 1: verificacao em producao (E027)

Medido em 2026-12-25 contra `https://visao-v2-kappa.vercel.app` (HTTP 200, `server: Vercel`) e
`https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1`. Toda linha abaixo tem a medicao, nao a promessa.

| Etapa | Resultado                   | Evidencia medida                                                                                                                                                                                                                                                                                        |
| ----- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E006  | ok                          | `curl -sI https://visao-v2-kappa.vercel.app/` -> **200**, `server: Vercel`, sem redirecionar para `vercel.com`. A variacao com o nome do time responde **302** para `vercel.com/sso-api` (preview protegido, como manda a etapa). Endereco oficial registrado em `docs/agentes/deploy-infra.md`.        |
| E008  | ok (por terceiros, #739)    | `grep emailRecipients\|phoneRecipients` = 0; `useNotificationConfig` usa `recipients:{emails,phones,webhookUrls}` e traduz a falha; `vitest src/components/notification-settings` **5/5**.                                                                                                              |
| E009  | ok (por terceiros, #739)    | `no-cors` = 0; testes de `StreamSettingsPage` + `useMediaMTX` **10/10**.                                                                                                                                                                                                                                |
| E010  | ok (#742)                   | `\|\| 0.8` = 0; `ppe_zones!` = 0; `vitest src/hooks/ppe` **6/6**.                                                                                                                                                                                                                                       |
| E011  | ok (por terceiros)          | `types.ts` so usa `substream_url` com `^https?://`; `npm run check:no-plain-rtsp` OK; `vitest src/components/dashboard` **8/8**.                                                                                                                                                                        |
| E012  | ok (#743)                   | le o id existente antes do upsert; `vitest src/components/settings/__tests__/useSettingsData.test.tsx` **3/3**.                                                                                                                                                                                         |
| E013  | ok (#744)                   | `sem_medicao` implementado, `const current = 0` ausente; `vitest src/pages/goals-alerts` **4/4**.                                                                                                                                                                                                       |
| E014  | ok (#759)                   | `categories.ts` sem `/productivity` e `/goals-alerts`; `npm run check:mobile-nav` exit 0; rotas continuam acessiveis por URL.                                                                                                                                                                           |
| E015  | ok, condicionado ao segredo | `grep "method: 'GET'"` = 1 linha; `vitest src/hooks/__tests__/useMapboxToken.test.tsx` **3/3**; `GET get-mapbox-token` -> **500** `Mapbox token not configured` e `POST` -> **405**. Falta **`MAPBOX_PUBLIC_TOKEN`** no projeto: sem ele o mapa mostra o aviso em vez do mapa. Ver "Pendencia do dono". |
| E016  | ok (por terceiros)          | `grep "x: width / 2"` = 0; `erroHistorico` exposto pelo hook e mostrado em `HeatmapVisualization.tsx`; `vitest src/hooks/__tests__/useHeatmap.test.tsx` **3/3**.                                                                                                                                        |
| E017  | ok (por terceiros)          | `getPublicUrl` = 0 em `useFirstSnapshot.ts` e `snapshotPersist.ts`; `assinarUrlsDaMiniatura` em `useCameras.ts`; `vitest src/lib/__tests__/cameraThumbnailUrl.test.ts` **7/7**.                                                                                                                         |
| E018  | ok (por terceiros)          | `grep -rn "ghcr.io/visao" src agent` = 0; `vitest src/test/pages/localAgentsInstrucoes.test.tsx` **1/1**; `cd agent && npm ci && npm run build` -> `dist/index.js` gerado (exit 0).                                                                                                                     |
| E019  | ok (por terceiros)          | `GET /version.json` -> `{"buildId":"829b70e8a138","timestamp":1798237740140}` (12 hex, nunca `unknown`); `vitest src/test/lib/buildVersion.test.ts` **4/4**.                                                                                                                                            |
| E020  | ok                          | `ingest.visao.local`/`mediamtx.example.com` = 0; aviso "Servidor de video ainda nao configurado" no cartao; `media_server_not_configured` tratado em `src/lib/livePreviewErrors.ts`; `vitest src/components/cameras` **17/17**.                                                                         |
| E021  | ok (por terceiros)          | `limit(50000)` = 0, contagem `count: 'exact', head: true`; `deno test _shared/__tests__/reportAggregation_test.ts` **12/12**.                                                                                                                                                                           |
| E022  | ok (por terceiros)          | `RATE_LIMITS.(strict\|default)` = 0; `deno test _shared/__tests__/rateLimiter_test.ts` **2/2**.                                                                                                                                                                                                         |
| E023  | ok (por terceiros)          | `99.8` = 0 no cartao; `vitest src/components/settings` **7/7**; D04 registrada em `decisoes.md`.                                                                                                                                                                                                        |
| E024  | ok (#754)                   | `GET /pricing` -> **200**; pagina corrigida.                                                                                                                                                                                                                                                            |
| E025  | ok (#756)                   | `alertmanager-silence` responde `{configured:false}` sem `ALERTMANAGER_URL`; D01 registrada.                                                                                                                                                                                                            |

## O que nao pode ser medido por requisicao simples

- **Cenario de camera real** (E011, E017): depende de camera cadastrada com `substream_url` e de uma
  primeira foto capturada. Onde nao ha camera no projeto, a prova e o teste automatizado da mesma linha
  de codigo, listado acima.
- **E021 `dry_run` e E022 `resolve-media-url` com usuario logado**: as edges respondem **401** sem JWT, o que
  confirma que estao publicadas e com verificacao de token. A chamada autenticada exige uma sessao real; a
  logica de contagem e de limitador esta coberta pelos testes Deno citados.

## Situacao do CI

`gh run list --branch main --limit 5` mostra as execucoes da `main` em **queued/pending** (Security,
Automacao local, Visual Regression, Chromatic, Performance, Continuous Deployment). Nenhuma falhou; a fila
nao esta andando, por isso os merges das PRs abertas ficam esperando. Nao ha falha nos checks obrigatorios.

## Pendencia do dono (una)

- **`MAPBOX_PUBLIC_TOKEN`**: criar conta/token publico no Mapbox e cadastrar o segredo no projeto
  `pmzxbffnbenkmzpnbehb`. Sem ele o mapa de cameras mostra "Mapbox token not configured". Proibido resolver
  por `VITE_*` (viraria publico no bundle) ou por POST na edge.

## Decisao de fluxo

Onda 1 **fechada**: E006 a E026 concluidas no CSV; E027 registrada aqui. A unica pendencia nao bloqueante e
o token do Mapbox, e o caminho ate ele nao passa por codigo.
