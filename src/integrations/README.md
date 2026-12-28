# Integrações — `src/integrations/`

Esta pasta tem **apenas** o cliente do Supabase:

| Arquivo              | Papel                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------- |
| `supabase/client.ts` | cliente `supabase-js` configurado com `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `supabase/types.ts`  | tipos gerados do banco (178 tabelas em `public`)                                            |

Não existe `@/integrations` reexportando Slack, Discord, WhatsApp, AWS, Azure,
GCP, Firebase, Stripe, MercadoPago, Twitch, YouTube, Zoom, Google Calendar,
Microsoft Graph ou Bitrix24 — nenhum desses aparece no código.

> **Bitrix24:** fora do ecossistema. Nada novo deve ser construído em cima dele;
> CRM, pipeline e automação são do próprio VISÃO. Ver
> `docs/estado/06-INTEGRACOES.md`.

As integrações reais (Telegram, Resend, MediaMTX, Mapbox, NVR Dahua, S3/R2,
webhooks de saída) vivem nas edge functions, nunca no front. O catálogo com
estado, segredo e onde cada uma roda está em `docs/INTEGRATIONS.md`.

## Regra

Nada de segredo no front. Chave de API, token de bot e credencial de serviço
ficam como segredo do Supabase e são usadas só dentro de `supabase/functions/`.
O que o navegador precisa receber passa por uma edge (`get-mapbox-token`,
`resolve-media-url`), nunca pelo `VITE_*` que vai no bundle.
