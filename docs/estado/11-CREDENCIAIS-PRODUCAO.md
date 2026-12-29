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

| Segredo                                                                                | Edges         | O que destrava                                                                                                                                                   |
| -------------------------------------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`                                               | 8             | **todo alerta operacional por Telegram.** Em produção há 7.184 escalonamentos 100% `telegram_not_configured`                                                     |
| `SILICONFLOW_API_KEY` (+ opcionais `SILICONFLOW_BASE_URL`, `SILICONFLOW_VISION_MODEL`) | 7             | **toda a camada de IA**: `analyze-image`, `compare-faces`, `detect-faces`, `detect-behavior`, `analyze-license-plate`, `generate-face-encoding`, `process-frame` |
| `LOVABLE_API_KEY`                                                                      | 7             | fallback do provedor de visão (só é lido quando `SILICONFLOW_API_KEY` não existe)                                                                                |
| `RESEND_API_KEY` (+ `MAINTENANCE_ALERT_EMAIL`, `MAINTENANCE_ALERT_FROM`)               | 2             | notificação por e-mail                                                                                                                                           |
| `WHATSAPP_API_URL`, `WHATSAPP_API_KEY`, `WHATSAPP_INSTANCE`                            | 1             | canal WhatsApp                                                                                                                                                   |
| `REPLICATE_API_TOKEN`                                                                  | 1 (`_shared`) | InsightFace: detect, encode, analyze, liveness, migrate                                                                                                          |
| `MAPBOX_PUBLIC_TOKEN`                                                                  | 1             | mapa de câmeras                                                                                                                                                  |
| `R2_*` (4) + `AWS_*`/`S3_COLD_BUCKET` (4)                                              | 4             | tiering de mídia: hot→warm→cold, `resolve-media-url`, `forget-user-media` (LGPD)                                                                                 |
| `MEDIAMTX_API_URL`, `_USER`, `_PASS`, `MEDIAMTX_HLS_BASE`                              | 2             | **streaming**: proxy da Control API e preview RTSP                                                                                                               |
| `ALERTMANAGER_URL`, `ALERTMANAGER_TOKEN`                                               | 1             | silenciar alerta no Alertmanager                                                                                                                                 |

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
| `SILICONFLOW_API_KEY`             |     7 | `analyze-image`, `analyze-license-plate`, `compare-faces`, `detect-behavior`, `detect-faces`, `generate-face-encoding`, `process-frame`                                                                            |
| `LOVABLE_API_KEY`                 |     0 | fallback de visão (`_shared/visionProvider.ts`), só lido sem `SILICONFLOW_API_KEY`                                                                                                                                 |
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

## 5.1 Reconfirmação em 2026-12-25 (etapas E002–E005 do plano de 200 etapas)

O conector `SUPABASE_VISAO_V2_MCP` foi reaberto nesta data e o estado acima foi **medido de novo**, agora
com resposta real de cada edge em vez de leitura de código.

| Acesso                 | Resultado medido                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------- |
| Banco (SQL)            | **OK** — PostgreSQL 17.6, projeto `pmzxbffnbenkmzpnbehb`, `select 1` respondendo        |
| Edge publicada         | **OK** — `detect-behavior`, `detect-faces`, `analyze-license-plate` respondem validação |
| Edge que exige segredo | **OK** — `frame-producer` devolve `401 unauthorized` sem o header de cron               |
| Migrations aplicadas   | **53** registradas; 470 no repositório (ver §5.2)                                       |
| Vercel                 | site publicado em `visao-v2-kappa.vercel.app`; sem acesso ao painel pela automação      |
| GitHub (escrita)       | **OK** — branch e push desta sessão                                                     |

### Segredos: confirmado com resposta real, não com leitura de código

`POST /functions/v1/detect-behavior` com `imageUrl` válida devolve, **literalmente**:

```
{"error":"Nenhum provedor de vis?o configurado: defina SILICONFLOW_API_KEY
 (ou, no modo antigo, LOVABLE_API_KEY) nos segredos das edge functions."}
```

É a prova de ponta a ponta do que a tabela do §3 já dizia: o código do provedor está correto e publicado,
e o único bloqueio é a **chave ausente**. As 7 edges de visão caem no mesmo ponto.

### Proteção das edges de cron: resolvida, contra o que se supunha

Havia a suspeita de "~10 edges de cron sem senha, acionáveis por qualquer um na internet". **Medido, é
falso**: chamada anônima com a chave pública devolve `401 unauthorized` em `cron-watchdog`,
`monitoring-center-dispatch`, `maintenance-alerts-dispatch`, `vault-coverage-watchdog`,
`stream-health-probe` e `webhook-retry`.

A proteção vem de `public.edge_function_cron_extra_headers` (migration `20261211120000`), que monta o
header `x-cron-secret` para as 17 edges que o exigem. Confirmado por consulta: a função existe e devolve
`x-cron-secret` para `cron-watchdog`. Dos 70 jobs ativos, 68 chamam o helper genérico — os 2 restantes
(`frame-producer-tick`, `timelapse-render-daily`) usam `cron_internal_secret()` e entregam segredo próprio.
**Nenhum dos 70 está exposto.**

## 5.2 As 416 migrations não registradas não são trabalho perdido

O repositório tem **470** migrations e o registro `supabase_migrations.schema_migrations` tem **53**. A
diferença de 416 assusta, mas significa **histórico não instrumentado**, não funcionalidade faltando: as
migrations antigas foram aplicadas por fora do CLI e nunca registraram a própria versão.

A prova é por resultado, não por registro. Das migrations de 13–24/12, que criam 28 tabelas, **9 nomes não
existem no banco**. Das 9, nenhuma é referenciada por uma única linha de código (`git grep` em `src/` e
`supabase/functions/` = **0 arquivos** para cada uma): `analysis_sessions`, `camera_snapshots`,
`continuous_analysis_configs`, `heatmap_data`, `notification_history`, `notification_templates`,
`recording_sessions`, `rule_violations`, `stream_stats`.

As demais **existem**: `zones`, `zone_events`, `registered_persons`, `recognition_logs`,
`stream_recordings`, `video_clips`, `ppe_zones`, `recording_configs`. Ou seja: o que o produto usa está
aplicado; o que nunca foi usado ficou no papel. Não há o que resgatar aqui — e nenhuma dessas 9 deve ser
aplicada só para "bater o registro", porque criaria tabela morta.

**Consequência prática:** o critério de "migration aplicada" neste repositório é **o objeto existir e
funcionar**, não a linha no registro. Quem tentar `supabase db push` contra produção vai tentar reexecutar
416 migrations antigas.

## 5.3 Politica de senha, sessao e tentativas — medido em 2026-12-26 (etapa E041)

A API de gestao (`GET /v1/projects/pmzxbffnbenkmzpnbehb/config/auth`) **nao** pode ser usada: sem token
pessoal ela responde `401 {"message":"No access token provided"}`, e nao existe token de gestao no
ambiente na epoca (o token apareceu em 27/12 — ver 5.4, que refaz a leitura pela fonte oficial).
Entao esta secao foi medida **por fora**: pelos endpoints publicos do GoTrue
(`/auth/v1/settings` com a chave publicavel de producao, e o proprio `/auth/v1/signup` respondendo o
motivo da recusa).

| Valor                                         | Medido                                                            | Como foi medido                                                                                |
| --------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `password_min_length`                         | **6**                                                             | signup com `abc` -> `422 weak_password` `"Password should be at least 6 characters."`          |
| Classes exigidas (maiuscula, numero, simbolo) | **nenhuma**                                                       | signup com `abcdef` nao foi recusado por senha (a recusa veio depois, de rate limit de e-mail) |
| Senha vazada (HaveIBeenPwned)                 | **desligado**                                                     | nenhuma recusa `weak_password` com motivo `pwned`; a unica recusa por senha foi `length`       |
| Confirmacao de e-mail                         | **exigida** (`mailer_autoconfirm = false`)                        | `/auth/v1/settings`                                                                            |
| Cadastro aberto                               | **sim** (`disable_signup = false`)                                | `/auth/v1/settings`                                                                            |
| Provedores sociais                            | **nenhum ligado** (so `email`); `google = false`                  | `/auth/v1/settings`                                                                            |
| Validade do token de acesso (`jwt_exp`)       | **nao exposta** publicamente                                      | so pelo painel (Authentication -> Sessions)                                                    |
| Rotacao do refresh token                      | **nao exposta** publicamente                                      | so pelo painel                                                                                 |
| Limite de tentativas de login                 | **nao testado** — nao foi possivel provar sem bloquear conta real | ver nota abaixo                                                                                |
| Janela de rate limit de e-mail                | **ativa**                                                         | apos 1 signup + 3 tentativas, o GoTrue respondeu `429 over_email_send_rate_limit`              |
| Protecao de senha vazada (captcha)            | **nao exposta** publicamente                                      | so pelo painel                                                                                 |

### O que isto significa para o negocio

O navegador exige **8 caracteres e 3 de 5 classes** (`src/lib/passwordPolicy.ts`), mas **o servidor aceita
6 caracteres sem nenhuma classe**. Quem chama a API de cadastro direto — script, Postman, ou outro sistema
integrado — cria conta com `abcdef`, e essa senha entra. A regra que o dono ve na tela **nao** esta
valendo no servidor.

Alem disso, **cadastro esta aberto** (`disable_signup = false`): qualquer pessoa na internet cria conta no
sistema, mesmo sem convite.

### O que ficou pendente e por que

`jwt_exp`, rotacao de refresh, captcha e limite de tentativas **so aparecem no painel** (o GoTrue nao os
publica). O limite de tentativas eu deliberadamente **nao** testei: provar significa errar a senha varias
vezes seguidas contra uma conta real, e o efeito colateral (bloqueio temporario para o dono) e pior que a
informacao. Ficam para a E042, que ja precisa abrir o painel para aplicar os valores.

### 5.4 Leitura direta pela API de gestao — refeita em 2026-12-27 (E041)

O token pessoal que faltava em 26/12 **existe agora** em `~/.supabase/access-token`, entao a leitura foi
refeita pela fonte oficial, sem inferencia:

```bash
curl -s -H "Authorization: Bearer $(cat ~/.supabase/access-token)" \
  https://api.supabase.com/v1/projects/pmzxbffnbenkmzpnbehb/config/auth
```

| Valor                            | Lido em 2026-12-27 | Situacao frente a regra do front (`src/lib/passwordPolicy.ts`: 8 chars, 3 de 5 classes) |
| -------------------------------- | ------------------ | --------------------------------------------------------------------------------------- |
| `password_min_length`            | **6**              | ❌ abaixo dos 8 exigidos na tela                                                        |
| `password_required_characters`   | **`null`**         | ❌ nenhuma classe exigida no servidor                                                   |
| `maximum_password_length`        | **`null`**         | sem teto (aceitavel)                                                                    |
| `jwt_exp`                        | **3600 s** (1 h)   | ✅ igual ao documentado                                                                 |
| `refresh_token_rotation_enabled` | **`true`**         | ✅ rotacao ligada                                                                       |
| `refresh_token_reuse_interval`   | **`null`**         | reuso nao bloqueado                                                                     |
| `security_captcha_enabled`       | **`false`**        | ❌ sem captcha no cadastro                                                              |
| `mailer_autoconfirm`             | **`false`**        | ✅ confirmacao de e-mail exigida                                                        |
| `disable_signup`                 | **`false`**        | ❌ cadastro aberto para a internet                                                      |

**Confirmado o que a medicao indireta de 26/12 suspeitava:** a regra de senha do navegador **nao** esta
valendo no servidor, e o cadastro esta aberto. A rotacao de refresh e a validade de 1 h **estao** certas.
O item de limite de tentativas continua sem teste (ver 5.3) e vai para a E042.

## 5.4 Token pessoal de gestao (Management API) - E046

Medido em 2026-12-26.

| Item                                          | Resultado         | Como foi medido                                                                                                               |
| --------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Token antigo citado no `MIGRATION_PLAN.md`    | **nao vale mais** | `~/.supabase/access-token.old` (21/11, 44 bytes) -> `GET /v1/projects/pmzxbffnbenkmzpnbehb` -> **401 `Invalid access token`** |
| `SUPABASE_ACCESS_TOKEN` no ambiente           | **ausente**       | `env` sem a variavel                                                                                                          |
| `sbp_*` real em algum arquivo do repo         | **nenhum**        | grep do prefixo em todo o repositorio                                                                                         |
| `migrate-helper` no codigo e no `config.toml` | **removida**      | pasta inexistente; sem entrada no `config.toml`                                                                               |

**O que nao da para medir daqui:** data de criacao e ultimo uso dos demais tokens da conta. Isso so aparece em
Dashboard > Account > Access Tokens; a Management API nao expoe a lista. Se houver token alem do antigo, ele precisa
ser revogado no painel - passo do dono.

## 6. Como foi medido

```bash
# segredos presentes
curl -s "https://api.supabase.com/v1/projects/pmzxbffnbenkmzpnbehb/secrets"   # 7 -> 9

# variaveis exigidas
grep -rhoE "Deno\.env\.get\(\s*['\"][A-Z0-9_]+['\"]" supabase/functions/ | sort -u   # 47
```

A API de gestão devolve **apenas o nome** do segredo, nunca o valor — por isso esta medição é segura
de repetir e nenhum valor aparece aqui.
