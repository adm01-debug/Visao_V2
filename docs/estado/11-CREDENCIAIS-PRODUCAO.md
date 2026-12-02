# 11 — Credenciais de produção: o que falta para as edges funcionarem

**Data:** 2026-12-02 · **Projeto:** `pmzxbffnbenkmzpnbehb` (produção) · **Fonte:** API de gestão do
Supabase (`GET /v1/projects/{ref}/secrets`) cruzada com todo `Deno.env.get()` de `supabase/functions/`

## 1. O fato

As 73 edge functions implantadas leem **47 variáveis de ambiente**. Produção tinha **7 segredos**, todos
nativos do Supabase. Nenhum segredo próprio do produto existia.

Isto não é dívida de código: o código está lá, implantado e `ACTIVE`. É dívida de **configuração**, e
explica a maior parte dos itens 🟨 de `10-PLANEJADO-VS-IMPLEMENTADO.md` que a auditoria teve de deixar
como "runtime NÃO VERIFICADO" por não ter acesso ao banco.

Uma edge que lê um segredo ausente não quebra o build nem acusa erro de tipo. Ela roda, cai no
`?? ''` e devolve uma recusa plausível — foi assim que isto passou meses invisível.

## 2. O que eu já resolvi

| Segredo               | Como                                                        | Efeito                                          |
| --------------------- | ----------------------------------------------------------- | ----------------------------------------------- |
| `CAMERA_VAULT_KEY`    | gerado nesta sessão, 64 chars (`secrets.token_urlsafe(48)`) | o cofre passa a poder cifrar                    |
| `CAMERA_VAULT_KEK_V1` | idem                                                        | o envelope de KEK passa a poder embrulhar a DEK |

São chaves **simétricas nossas**, não credencial de terceiro: dava para gerar sem depender de conta
externa. Foi seguro criar agora porque `camera_credentials` tem **0 linhas** — não há dado cifrado com
chave antiga para perder. Rotação depois é pelo `rotate_camera_vault_key` / `rewrap_camera_vault_kek`.

O valor fica **somente** no cofre de segredos do Supabase, que é o registro oficial. Não está em
nenhum commit, log ou doc.

## 3. O que depende de conta de terceiro do dono

Estas eu **não** posso criar: exigem conta, cartão ou aprovação em serviço externo.

| Segredo                                                                  | Edges         | O que destrava                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------ | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`                                 | 8             | **todo alerta operacional por Telegram.** Em produção há 7.184 escalonamentos 100% `telegram_not_configured`                                                                                                                                                                                                                                                                                                                                                         |
| `SILICONFLOW_API_KEY`                                                    | 7             | **toda a camada de IA**: `analyze-image`, `compare-faces`, `detect-faces`, `detect-behavior`, `analyze-license-plate`, `generate-face-encoding`, `process-frame`. Decisão do dono em 2026-12-02: a camada passou do Lovable para a SiliconFlow. Opcionais: `SILICONFLOW_BASE_URL` (padrão `https://api.siliconflow.com/v1`; use `https://api.siliconflow.cn/v1` se a conta for da região China) e `SILICONFLOW_VISION_MODEL` (padrão `Qwen/Qwen2.5-VL-72B-Instruct`) |
| `LOVABLE_API_KEY`                                                        | 0 (fallback)  | **Não é mais a chave principal.** As 7 edges resolvem o provedor em `supabase/functions/_shared/visionProvider.ts`: se `SILICONFLOW_API_KEY` existir, ela ganha; o Lovable só atende se a chave nova não estiver cadastrada, para nenhuma edge regredir durante a troca                                                                                                                                                                                              |
| `RESEND_API_KEY` (+ `MAINTENANCE_ALERT_EMAIL`, `MAINTENANCE_ALERT_FROM`) | 2             | notificação por e-mail                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `WHATSAPP_API_URL`, `WHATSAPP_API_KEY`, `WHATSAPP_INSTANCE`              | 1             | canal WhatsApp                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `REPLICATE_API_TOKEN`                                                    | 1 (`_shared`) | InsightFace: detect, encode, analyze, liveness, migrate                                                                                                                                                                                                                                                                                                                                                                                                              |
| `MAPBOX_PUBLIC_TOKEN`                                                    | 1             | mapa de câmeras                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `R2_*` (4) + `AWS_*`/`S3_COLD_BUCKET` (4)                                | 4             | tiering de mídia: hot→warm→cold, `resolve-media-url`, `forget-user-media` (LGPD)                                                                                                                                                                                                                                                                                                                                                                                     |
| `MEDIAMTX_API_URL`, `_USER`, `_PASS`, `MEDIAMTX_HLS_BASE`                | 2             | **streaming**: proxy da Control API e preview RTSP                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `ALERTMANAGER_URL`, `ALERTMANAGER_TOKEN`                                 | 1             | silenciar alerta no Alertmanager                                                                                                                                                                                                                                                                                                                                                                                                                                     |

## 4. O que é configuração, não credencial

Valores que não são segredo e podem ser definidos sem conta externa:

`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (os mesmos valores já presentes como
`SUPABASE_URL` / publishable key), `LOG_LEVEL`, `ENVIRONMENT`, `AWS_REGION`, `S3_COLD_STORAGE_CLASS`,
`VAULT_WATCHDOG_DEDUP_MIN`, `MEDIAMTX_ADMIN_ROLES`, `ADMIN_IPS`, `TRUSTED_IPS`, `BLOCKED_IPS`.

E dois que são segredos nossos, geráveis quando a funcionalidade for ligada:
`INGEST_WEBHOOK_SECRET` (ingest RTMP), `RETENTION_SECRET` (`run-retention`, `csp-anomaly-notify`),
`PROMETHEUS_METRICS_BEARER_TOKEN` (`metrics-prometheus`),
`CSP_ALERT_TELEGRAM_BOT_TOKEN` / `CSP_ALERT_TELEGRAM_CHAT_ID` (podem reusar o bot principal).

`MIGRATE_HELPER_ACCESS_KEY` **não** deve ser criado: `migrate-helper` entrega `service_role` e `db_url`
(achado crítico 2) e **não está implantada** em produção. O caminho é remover a função do repo e do
`config.toml`, não configurá-la.

## 5. Tabela completa, gerada do código

Cruzamento de `Deno.env.get()` em `supabase/functions/` com os segredos presentes. 43 ausentes.

| Variável                          | Edges | Quem lê                                                                                                                                                                                                            |
| --------------------------------- | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ADMIN_IPS`                       |     1 | `check-ip`                                                                                                                                                                                                         |
| `ALERTMANAGER_TOKEN`              |     1 | `alertmanager-silence`                                                                                                                                                                                             |
| `ALERTMANAGER_URL`                |     1 | `alertmanager-silence`                                                                                                                                                                                             |
| `AWS_ACCESS_KEY_ID`               |     3 | `archive-warm-to-cold`, `forget-user-media`, `resolve-media-url`                                                                                                                                                   |
| `AWS_REGION`                      |     3 | `archive-warm-to-cold`, `forget-user-media`, `resolve-media-url`                                                                                                                                                   |
| `AWS_SECRET_ACCESS_KEY`           |     3 | `archive-warm-to-cold`, `forget-user-media`, `resolve-media-url`                                                                                                                                                   |
| `BLOCKED_IPS`                     |     1 | `check-ip`                                                                                                                                                                                                         |
| `CSP_ALERT_TELEGRAM_BOT_TOKEN`    |     1 | `csp-anomaly-notify`                                                                                                                                                                                               |
| `CSP_ALERT_TELEGRAM_CHAT_ID`      |     1 | `csp-anomaly-notify`                                                                                                                                                                                               |
| `ENVIRONMENT`                     |     1 | `check-ip`                                                                                                                                                                                                         |
| `INGEST_WEBHOOK_SECRET`           |     1 | `ingest-auth`                                                                                                                                                                                                      |
| `LOG_LEVEL`                       |     1 | `_shared`                                                                                                                                                                                                          |
| `LOVABLE_API_KEY`                 |     7 | `analyze-image`, `analyze-license-plate`, `compare-faces`, `detect-behavior`, `detect-faces`, `generate-face-encoding`, `process-frame`                                                                            |
| `MAINTENANCE_ALERT_EMAIL`         |     1 | `maintenance-alerts-dispatch`                                                                                                                                                                                      |
| `MAINTENANCE_ALERT_FROM`          |     1 | `maintenance-alerts-dispatch`                                                                                                                                                                                      |
| `MAPBOX_PUBLIC_TOKEN`             |     1 | `get-mapbox-token`                                                                                                                                                                                                 |
| `MEDIAMTX_ADMIN_ROLES`            |     1 | `mediamtx-proxy`                                                                                                                                                                                                   |
| `MEDIAMTX_API_PASS`               |     1 | `mediamtx-proxy`                                                                                                                                                                                                   |
| `MEDIAMTX_API_URL`                |     1 | `mediamtx-proxy`                                                                                                                                                                                                   |
| `MEDIAMTX_API_USER`               |     1 | `mediamtx-proxy`                                                                                                                                                                                                   |
| `MEDIAMTX_HLS_BASE`               |     1 | `rtsp-preview`                                                                                                                                                                                                     |
| `MIGRATE_HELPER_ACCESS_KEY`       |     1 | `migrate-helper`                                                                                                                                                                                                   |
| `PROMETHEUS_METRICS_BEARER_TOKEN` |     1 | `metrics-prometheus`                                                                                                                                                                                               |
| `R2_ACCESS_KEY_ID`                |     4 | `archive-warm-to-cold`, `forget-user-media`, `promote-hot-to-warm`, `resolve-media-url`                                                                                                                            |
| `R2_ACCOUNT_ID`                   |     4 | `archive-warm-to-cold`, `forget-user-media`, `promote-hot-to-warm`, `resolve-media-url`                                                                                                                            |
| `R2_SECRET_ACCESS_KEY`            |     4 | `archive-warm-to-cold`, `forget-user-media`, `promote-hot-to-warm`, `resolve-media-url`                                                                                                                            |
| `R2_WARM_BUCKET`                  |     4 | `archive-warm-to-cold`, `forget-user-media`, `promote-hot-to-warm`, `resolve-media-url`                                                                                                                            |
| `REPLICATE_API_TOKEN`             |     1 | `_shared`                                                                                                                                                                                                          |
| `RESEND_API_KEY`                  |     2 | `maintenance-alerts-dispatch`, `send-alert-notification`                                                                                                                                                           |
| `RETENTION_SECRET`                |     2 | `csp-anomaly-notify`, `run-retention`                                                                                                                                                                              |
| `S3_COLD_BUCKET`                  |     3 | `archive-warm-to-cold`, `forget-user-media`, `resolve-media-url`                                                                                                                                                   |
| `S3_COLD_STORAGE_CLASS`           |     1 | `archive-warm-to-cold`                                                                                                                                                                                             |
| `TELEGRAM_BOT_TOKEN`              |     8 | `connectivity-resolution-alert`, `cron-watchdog`, `cron-watchdog-escalate`, `glacier-stuck-monitor`, `maintenance-alerts-dispatch`, `preview-telemetry-alert`, `vault-coverage-watchdog`, `watchdog-ack-sla-alert` |
| `TELEGRAM_CHAT_ID`                |     8 | `connectivity-resolution-alert`, `cron-watchdog`, `cron-watchdog-escalate`, `glacier-stuck-monitor`, `maintenance-alerts-dispatch`, `preview-telemetry-alert`, `vault-coverage-watchdog`, `watchdog-ack-sla-alert` |
| `TRUSTED_IPS`                     |     1 | `check-ip`                                                                                                                                                                                                         |
| `VAULT_WATCHDOG_DEDUP_MIN`        |     1 | `vault-coverage-watchdog`                                                                                                                                                                                          |
| `VITE_SUPABASE_PUBLISHABLE_KEY`   |     2 | `admin-slow-queries`, `health`                                                                                                                                                                                     |
| `VITE_SUPABASE_URL`               |     3 | `admin-slow-queries`, `health`, `run-retention`                                                                                                                                                                    |
| `WHATSAPP_API_KEY`                |     1 | `send-alert-notification`                                                                                                                                                                                          |
| `WHATSAPP_API_URL`                |     1 | `send-alert-notification`                                                                                                                                                                                          |
| `WHATSAPP_INSTANCE`               |     1 | `send-alert-notification`                                                                                                                                                                                          |

## 6. Como foi medido

```bash
# segredos presentes
curl -s "https://api.supabase.com/v1/projects/pmzxbffnbenkmzpnbehb/secrets"   # 7 -> 9

# variaveis exigidas
grep -rhoE "Deno\.env\.get\(\s*['\"][A-Z0-9_]+['\"]" supabase/functions/ | sort -u   # 47
```

A API de gestão devolve **apenas o nome** do segredo, nunca o valor — por isso esta medição é segura
de repetir e nenhum valor aparece aqui.
