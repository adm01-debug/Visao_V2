# ⚙️ Environment Variables - Projeto VISÃO

## Variáveis de Ambiente

---

## 1. Supabase (Obrigatórias)

| Variável                        | Descrição               |
| ------------------------------- | ----------------------- |
| `VITE_SUPABASE_URL`             | URL do projeto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave anônima pública   |

```env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 2. Streaming

| Variável                   | Descrição                     | Default                 |
| -------------------------- | ----------------------------- | ----------------------- |
| `VITE_MEDIAMTX_HLS_URL`    | URL do MediaMTX (HLS)         | `http://localhost:8888` |
| `VITE_MEDIAMTX_WEBRTC_URL` | URL do MediaMTX (WebRTC/WHEP) | `http://localhost:8889` |
| `VITE_MEDIAMTX_RTSP_URL`   | URL do MediaMTX (RTSP)        | `rtsp://localhost:8554` |

Os tres nomes acima sao os que `src/hooks/streaming/useMediaMTX.ts` le e os que o
gate `scripts/check-env-contract.mjs` exige.

---

## 3. Integrações

Segredos de integracao **nao** sao variaveis `VITE_*`: tudo com esse prefixo vai para o
bundle publico. Eles ficam no ambiente das edge functions:

| Variável (servidor)   | Usada por                      | Descrição             |
| --------------------- | ------------------------------ | --------------------- |
| `TELEGRAM_BOT_TOKEN`  | edge `send-telegram`           | Token do bot Telegram |
| `RESEND_API_KEY`      | edge `send-alert-notification` | API key do Resend     |
| `MAPBOX_PUBLIC_TOKEN` | edge `get-mapbox-token`        | Token do Mapbox       |

O mapa recebe o token pela edge `get-mapbox-token` (`supabase/functions/get-mapbox-token/index.ts:28`)
e nao por `import.meta.env` — `src/hooks/useMapboxToken.ts`.

---

## 4. Feature Flags

| Variável                | Descrição           | Default |
| ----------------------- | ------------------- | ------- |
| `VITE_ENABLE_ANALYTICS` | Habilitar analytics | `true`  |

`VITE_ENABLE_PWA`, `VITE_ENABLE_FACE_RECOGNITION` e `VITE_ENABLED_FEATURES` **nao
existem** no codigo: PWA e reconhecimento facial sao ligados por rota/pagina, nao
por flag de ambiente.

---

## 5. Desenvolvimento

| Variável       | Descrição  |
| -------------- | ---------- |
| `VITE_API_URL` | URL da API |

`VITE_DEBUG` e `VITE_LOG_LEVEL` nao sao lidos pelo app.

---

## 6. Exemplo Completo

```env
# .env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbG...

# Streaming
VITE_MEDIAMTX_HLS_URL=http://localhost:8888
VITE_MEDIAMTX_WEBRTC_URL=http://localhost:8889
VITE_MEDIAMTX_RTSP_URL=rtsp://localhost:8554

# Features
VITE_ENABLE_ANALYTICS=true

# Dev
VITE_API_URL=http://localhost:3000
```

---

## 7. Secrets (Supabase Edge Functions)

```bash
supabase secrets set OPENAI_API_KEY=xxx
supabase secrets set TELEGRAM_BOT_TOKEN=xxx
```

---

## 8. Validação

```typescript
// Verificar variáveis obrigatórias
const requiredEnvVars = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'];

requiredEnvVars.forEach((key) => {
  if (!import.meta.env[key]) {
    throw new Error(`Missing: ${key}`);
  }
});
```

---

**Última atualização:** 06/01/2026
