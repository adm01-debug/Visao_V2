# Integrações

Só está listado aqui o que tem código neste repositório. Serviço de terceiro que
não aparece em `supabase/functions/` nem em `src/` não entra na lista — inclusive
Bitrix24, que está fora do ecossistema.

## Resumo

| Integração                | Para que serve                        | Onde vive                                                     | Segredo                                                                           |
| ------------------------- | ------------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Supabase                  | banco, login, storage, realtime, cron | `src/integrations/supabase/`, `supabase/migrations/`          | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| Telegram                  | alerta imediato no celular            | edges `notify-alert`, `send-alert-notification`, `telegram-*` | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET`               |
| E-mail (Resend)           | relatório e resumo por e-mail         | `send-alert-notification`, edges de relatório                 | `RESEND_API_KEY`, `REPORT_EMAIL_FROM`, `REPORT_EMAIL_TO`                          |
| MediaMTX                  | vídeo ao vivo (HLS/WebRTC)            | painel e edges `mediamtx-*`                                   | `MEDIAMTX_API_URL`, `MEDIAMTX_API_USER`, `MEDIAMTX_API_PASS`, `MEDIAMTX_HLS_BASE` |
| Mapbox                    | mapa com posição das câmeras          | edge `get-mapbox-token`                                       | `MAPBOX_PUBLIC_TOKEN`                                                             |
| NVR Dahua (CGI)           | baixar gravação do gravador           | edge `nvr-recording-download`                                 | credenciais do NVR no cadastro da câmera                                          |
| S3 / R2                   | mídia fria e cópia de aquecimento     | edges de restauração e cópia                                  | `S3_COLD_BUCKET`, `S3_COLD_STORAGE_CLASS`, `AWS_*`, `R2_*`                        |
| Webhooks de saída         | avisar sistema de terceiro            | edges `webhook-*` (`docs/WEBHOOKS.md`)                        | `WEBHOOK_SIGNING_SECRET`                                                          |
| WhatsApp                  | aviso por mensagem                    | edge de integração WhatsApp                                   | `WHATSAPP_API_URL`, `WHATSAPP_API_KEY`, `WHATSAPP_INSTANCE`                       |
| Alertmanager / Prometheus | métrica e alerta de infraestrutura    | edges de observabilidade                                      | `ALERTMANAGER_URL`, `ALERTMANAGER_TOKEN`, `PROMETHEUS_METRICS_BEARER_TOKEN`       |

Os nomes dos segredos acima vêm de `Deno.env.get(...)` nas edges; valor nunca
entra no repositório.

## Telegram

Cadastre o bot no `@BotFather`, pegue o token e o `chat_id` do grupo, grave como
segredo do Supabase e mande um alerta de teste pela tela de Configurações →
Notificações. Não existe um bot com comandos (`/start`, `/status`): o Telegram é
canal de saída.

## E-mail (Resend)

`RESEND_API_KEY` no cofre de segredos, remetente verificado em
`REPORT_EMAIL_FROM`. O envio sai pelas edges de notificação, não do navegador.

## MediaMTX

O painel consome o HLS em `VITE_MEDIAMTX_HLS_URL` (dev: `http://localhost:8888`).
As edges `mediamtx-*` falam com a API de controle do servidor usando
`MEDIAMTX_API_URL` e as credenciais de admin. O arquivo `mediamtx.yml` do
repositório define gravação em disco.

## Mapbox

O token **não** vai para o bundle: o cliente chama a edge `get-mapbox-token`
(`src/hooks/useMapboxToken.ts`) e ela devolve o `MAPBOX_PUBLIC_TOKEN`. Sem o
segredo configurado o mapa não carrega — o resto do painel funciona.

## NVR Dahua

A edge `nvr-recording-download` fala CGI com o gravador. Precisa da câmera
cadastrada com endereço e credenciais do NVR; sem isso o botão de baixar
gravação responde erro, não uma gravação vazia.

## Webhooks de saída

Configurados por URL na aba Webhooks de Configurações (`notification_configs.webhook_urls`),
enviados com HMAC e histórico em `webhook_deliveries`. O contrato completo está
em `docs/WEBHOOKS.md`.

## Supabase

Banco com RLS em todas as tabelas, login, storage com buckets privados, realtime
e o agendador de cron. Detalhes em `docs/SUPABASE_GUIDE.md` e
`docs/DATABASE.md`.
