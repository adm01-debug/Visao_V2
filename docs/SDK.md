# SDK — cliente TypeScript da API pública

O SDK é **código dentro deste repositório**, não um pacote publicado. Não existe
`@visao/sdk` no npm: o cliente vive em `src/sdk/visao-api-client.ts` e os tipos
do contrato em `src/sdk/visao-api.ts`, ambos gerados a partir de
`public/openapi.yaml` por `node scripts/generate-api-sdk.mjs`.

| Coisa                    | Onde                                                 |
| ------------------------ | ---------------------------------------------------- |
| Cliente                  | `src/sdk/visao-api-client.ts`                        |
| Tipos do contrato        | `src/sdk/visao-api.ts`                               |
| Contrato                 | `public/openapi.yaml`                                |
| Gerador                  | `scripts/generate-api-sdk.mjs`                       |
| Verificação de sincronia | `npm run sdk:check`                                  |
| Servidor                 | edge `public-api` (`supabase/functions/public-api/`) |

> Não edite `src/sdk/visao-api.ts` à mão: ele é sobrescrito pelo gerador. A
> fonte da verdade é `public/openapi.yaml`.

---

## 1. Instalar

Não há instalação por pacote. O cliente é importado por caminho relativo dentro
do app:

```ts
import { VisaoClient } from '@/sdk/visao-api-client';
```

Para usar de fora do repositório, copie `src/sdk/visao-api-client.ts` e
`src/sdk/visao-api.ts`; eles não têm dependência externa além do `fetch` nativo.

---

## 2. Configurar

```ts
import { VisaoClient } from '@/sdk/visao-api-client';

const client = new VisaoClient({
  token: '<jwt do usuário>', // obrigatório
  // baseUrl tem padrão: https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/public-api
});
```

Opções de `VisaoClientOptions`:

| Opção     | Obrigatória | Padrão                                                             |
| --------- | ----------- | ------------------------------------------------------------------ |
| `token`   | sim         | — (vai em `Authorization: Bearer`)                                 |
| `baseUrl` | não         | `https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/public-api` |
| `fetchFn` | não         | `fetch` global (útil em teste)                                     |

Não existe `apiKey` nem `projectId`: a API aceita **somente** o JWT do Supabase
do usuário. O token sai do login, que é do Supabase — não do SDK.

---

## 3. Autenticação

O login e o tempo real **não** passam pelo SDK; são do Supabase
(`@supabase/supabase-js`, já configurado em `src/integrations/supabase/client.ts`).

```ts
import { supabase } from '@/integrations/supabase/client';

const { data, error } = await supabase.auth.signInWithPassword({ email, password });
if (error) throw error;

const client = new VisaoClient({ token: data.session.access_token });
```

A edge `public-api` valida o JWT contra o GoTrue e aplica RLS com o usuário do
token. Sem `Authorization` a resposta é `401` com código `UNAUTHORIZED`.

---

## 4. Métodos

Todos os métodos devolvem `Promise` e lançam `Error` com a mensagem
`VISÃO API <status>: <corpo>` quando a resposta não é 2xx.

### Estado

| Método     | Chamada HTTP     |
| ---------- | ---------------- |
| `health()` | `GET /v1/health` |
| `status()` | `GET /v1/status` |

### Câmeras

| Método                                                                    | Chamada HTTP                   |
| ------------------------------------------------------------------------- | ------------------------------ |
| `listCameras({ page, limit, filter, order })`                             | `GET /v1/cameras`              |
| `getCamera(id)`                                                           | `GET /v1/cameras/{id}`         |
| `createCamera({ name, location, latitude?, longitude? })`                 | `POST /v1/cameras`             |
| `updateCamera(id, { name?, location?, latitude?, longitude?, version? })` | `PATCH /v1/cameras/{id}`       |
| `deleteCamera(id)`                                                        | `DELETE /v1/cameras/{id}`      |
| `armCamera(id, reason?)`                                                  | `POST /v1/cameras/{id}/arm`    |
| `disarmCamera(id, reason)`                                                | `POST /v1/cameras/{id}/disarm` |

`updateCamera` usa concorrência otimista: envie o `version` que recebeu. Versão
desatualizada devolve `409` ("Camera not found, without access or version
conflict").

### Zonas

| Método                                                              | Chamada HTTP            |
| ------------------------------------------------------------------- | ----------------------- |
| `listZones({ camera_id })`                                          | `GET /v1/zones`         |
| `createZone({ camera_id, name, type, points, color?, is_active? })` | `POST /v1/zones`        |
| `updateZone(id, { name?, type?, points?, color?, is_active? })`     | `PATCH /v1/zones/{id}`  |
| `deleteZone(id)`                                                    | `DELETE /v1/zones/{id}` |

`type` aceita `intrusion`, `loitering`, `counting`, `perimeter` ou `exclusion`.
`points` é a lista de vértices do polígono no quadro da câmera.

### Pessoas

| Método                                                                                   | Chamada HTTP             |
| ---------------------------------------------------------------------------------------- | ------------------------ |
| `listPeople({ page, limit, filter, order })`                                             | `GET /v1/people`         |
| `getPerson(id)`                                                                          | `GET /v1/people/{id}`    |
| `createPerson({ name, list_type?, role?, department?, notes?, photo_url?, is_active? })` | `POST /v1/people`        |
| `updatePerson(id, {...})`                                                                | `PATCH /v1/people/{id}`  |
| `deletePerson(id)`                                                                       | `DELETE /v1/people/{id}` |

`list_type` aceita `none`, `whitelist`, `blacklist` ou `vip`.

### Alertas

| Método                                | Chamada HTTP                       |
| ------------------------------------- | ---------------------------------- |
| `getAlert(id)`                        | `GET /v1/alerts/{id}`              |
| `acknowledgeAlert(id)`                | `POST /v1/alerts/{id}/acknowledge` |
| `deleteAlert(id)`                     | `DELETE /v1/alerts/{id}`           |
| `panic({ camera_id?, description? })` | `POST /v1/panic`                   |

Não existe `markAsRead`: o equivalente é `acknowledgeAlert`. A lista de alertas
sai por `listEvents` e o recorte agregado por `eventsSummary`.

### Eventos

| Método                                          | Chamada HTTP             |
| ----------------------------------------------- | ------------------------ |
| `listEvents({ from, to, filter, page, limit })` | `GET /v1/events`         |
| `eventsSummary({ from, to, filter })`           | `GET /v1/events/summary` |

### Gravações e clipes

| Método                                                                                      | Chamada HTTP                  |
| ------------------------------------------------------------------------------------------- | ----------------------------- |
| `listRecordings({ status, camera_id, from, to, page, limit })`                              | `GET /v1/recordings`          |
| `createRecording({ camera_id, file_url, start_time, end_time, duration?, thumbnail_url? })` | `POST /v1/recordings`         |
| `recordingUrl(id, ttl = 3600)`                                                              | `GET /v1/recordings/{id}/url` |
| `deleteRecording(id)`                                                                       | `DELETE /v1/recordings/{id}`  |
| `clipUrl(id, ttl = 3600)`                                                                   | `GET /v1/clips/{id}/url`      |

`ttl` é em segundos; as URLs assinadas expiram nele.

### Análise

| Método                                     | Chamada HTTP                    |
| ------------------------------------------ | ------------------------------- |
| `analyticsDashboard({ days })`             | `GET /v1/analytics/dashboard`   |
| `analyticsAlerts({ days, group_by })`      | `GET /v1/analytics/alerts`      |
| `analyticsRecognition({ days, group_by })` | `GET /v1/analytics/recognition` |

`group_by` aceita `day` ou `hour`.

### Reconhecimento facial

| Método                                                                           | Chamada HTTP                    |
| -------------------------------------------------------------------------------- | ------------------------------- |
| `identifyFace({ image_base64?, image_url?, threshold?, limit? })`                | `POST /v1/recognition/identify` |
| `compareFaces({ image1_base64?, image2_base64?, image1?, image2?, threshold? })` | `POST /v1/recognition/compare`  |

O cadastro de pessoa **não** passa pelo SDK: `createPerson` guarda os dados e a
foto (`photo_url`); o encoding facial é gerado pelo processamento interno.

---

## 5. Tratamento de erro

```ts
try {
  await client.getCamera(id);
} catch (e) {
  // "VISÃO API 404: {...}"
  console.error(e instanceof Error ? e.message : e);
}
```

Os códigos de negócio (`UNAUTHORIZED`, `VALIDATION_ERROR`, ...) vêm no corpo,
dentro de `error.code` — ver `docs/API_CONVENTIONS.md`.

---

## 6. Tempo real

Não existe WebSocket no SDK. Os eventos chegam pelo **Supabase Realtime**:

```ts
import { supabase } from '@/integrations/supabase/client';

const canal = supabase
  .channel('alerts-tela')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'alerts' }, (payload) => {
    console.log('Novo alerta:', payload.new);
  })
  .subscribe();

// ao desmontar
supabase.removeChannel(canal);
```

Para sistemas externos, o caminho é o **webhook de saída** descrito em
`docs/WEBHOOKS.md`.

---

## 7. Regerar o SDK

```bash
npm run sdk:check   # falha se `src/sdk/visao-api.ts` estiver fora de sincronia
node scripts/generate-api-sdk.mjs   # reescreve os tipos a partir de public/openapi.yaml
```

Mudou a API? Altere `public/openapi.yaml` primeiro, rode o gerador e commite os
três arquivos juntos.
