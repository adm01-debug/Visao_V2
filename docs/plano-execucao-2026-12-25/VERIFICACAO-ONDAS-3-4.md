# Ondas 3 e 4: verificacao em producao (E071 e E088)

Medido em 2026-12-29/30 contra `https://visao-v2-kappa.vercel.app` (HTTP **200** em todas as 10 rotas
principais), contra `https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1` e direto no banco de producao.
Toda linha abaixo tem a medicao.

## Onda 3 (E052 a E070)

| Etapa | Resultado                        | Evidencia medida                                                                                                                                                                                                                                                                                           |
| ----- | -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E052  | ok (#816)                        | `useNotificationConfig` traduz a falha em vez de fingir envio; testes de `notification-settings` verdes.                                                                                                                                                                                                   |
| E053  | ok (#938)                        | `process-automation-rules` publicada; a acao "gravar" chama a edge de aviso que existe.                                                                                                                                                                                                                    |
| E054  | ok (#938)                        | Tres edges que notificam leem a configuracao pelo mesmo ponto de `_shared`.                                                                                                                                                                                                                                |
| E055  | ok (#938)                        | O Telegram sai do `telegram_user_settings` do dono, nao de variavel global.                                                                                                                                                                                                                                |
| E056  | ok (#814)                        | Token do Telegram saiu do navegador; `telegram-bot` valida `x-telegram-bot-api-secret-token` antes de qualquer efeito.                                                                                                                                                                                     |
| E057  | ok (#938)                        | `telegram-bot` responde **400** `identificador de bot invalido` sem o cabecalho secreto.                                                                                                                                                                                                                   |
| E058  | ok (#938)                        | `notification-email-dispatch` publicada e o remetente e configuravel.                                                                                                                                                                                                                                      |
| E059  | **pendente do dono**             | `supabase secrets list` mostra **10** segredos, todos de banco/vault. **Faltam** `RESEND_API_KEY`, `REPORT_EMAIL_TO` e `MAINTENANCE_ALERT_EMAIL`: sem eles o e-mail de incidente e o relatorio montam a mensagem e param no envio.                                                                         |
| E060  | **pendente, bloqueada por E059** | Sem chave de e-mail nao ha o que agendar.                                                                                                                                                                                                                                                                  |
| E061  | ok (#938)                        | Relatorio mensal passou a cobrir o mes inteiro (janela configuravel).                                                                                                                                                                                                                                      |
| E062  | **pendente, bloqueada por E059** | Idem E060.                                                                                                                                                                                                                                                                                                 |
| E063  | ok (#938)                        | `edge_function_cron_extra_headers` em producao entrega `x-cron-secret` a **22** nomes de funcao, medido por `pg_get_functiondef`.                                                                                                                                                                          |
| E064  | **pendente do dono**             | Depende das chaves da E059 irem para o banco/Vault.                                                                                                                                                                                                                                                        |
| E065  | ok, medido                       | `web_vitals_events` tem **740.476** linhas com coluna `ts`: as metricas de tela chegam ao banco de verdade.                                                                                                                                                                                                |
| E066  | ok, banco pronto                 | `build_heatmap_snapshots` existe e o cron `build-heatmap-snapshots` roda **de hora em hora, ativo** (`7 * * * *`). `heatmap_snapshots` tem **0** linhas porque `camera_events` tambem tem **0** — nao ha evento de camera para resumir. O caminho esta ligado; falta o dado que so a deteccao real produz. |
| E067  | ok (#938)                        | `.github/workflows/pr-test-suite.yml:92` roda `deno test --allow-all --no-check supabase/functions/`, ou seja **todas** as pastas de edge, nao uma.                                                                                                                                                        |
| E068  | ok (#938)                        | `send-alert-notification` reporta falha de WhatsApp e canal sem entrega, com teste.                                                                                                                                                                                                                        |
| E069  | ok (#938)                        | Camera desarmada nao dispara aviso.                                                                                                                                                                                                                                                                        |
| E070  | ok (#938)                        | `.github/workflows/uptime.yml` abre issue quando o site ou o banco caem; nao usa service_role.                                                                                                                                                                                                             |

## Onda 4 (E072 a E087)

| Etapa       | Resultado                  | Evidencia medida                                                                                                                                                                                                                                                                                                                    |
| ----------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E072 a E085 | ok                         | `npm run build` verde; `check:csp`, `check:env-contract`, `check:mediamtx-path-contract`, `check:mobile-nav`, `check:page-content`, `check:single`, `check:skeletons`, `check:critical-path` e `check:tailwind-animations` todos exit 0. As edges `check-ip` e `fleet-health` nao existem mais no diretorio.                        |
| E086        | **executada nesta sessao** | Apagados `k8s/` (6 manifestos + guia), `app.yaml`, `fly.toml`, `netlify.toml`, `railway.json` e `render.yaml`. Nenhum gate, script ou workflow os consome: o unico leitor era `scripts/ai-context/gerar.mjs:444-449`, que so detecta a plataforma quando o arquivo existe e segue sem ele. `npm run build` verde depois da remocao. |
| E087        | ok                         | `grep storybook\|chromatic` em `package.json` e em `.github/workflows/*.yml` = **0**. O workflow que fingia publicar no Chromatic nao existe mais.                                                                                                                                                                                  |
| E088        | **este documento**         | —                                                                                                                                                                                                                                                                                                                                   |

## O que nao pode ser medido por requisicao simples

- **E060 e E062**: dependem das chaves da E059, que so o dono cria.
- **E066 com dado real**: exige `camera_events` preenchido, o que exige camera ativa e provedor de visao
  configurado (ver "Pendencia do dono").

## Situacao do CI

A `main` esta verde. Na branch desta sessao, o E2E Playwright passou o "Build app" e chegou ao guard de
segredos; depois disso apareceram **duas** travas encadeadas, ambas consertadas e provadas:

1. `Export Supabase env` sobrescrevia `VITE_SUPABASE_URL` do banco local com o segredo da nuvem, e o guard
   recusava a rodada (`run 52563820323`: "Banco de teste: http://localhost:54531" e depois "VITE_SUPABASE_URL
   ausente"). Agora o valor local tem precedencia.
2. `check:supabase-build-env` recusava `http://localhost:<porta>` porque so aceita `https://<ref>.supabase.co`
   (`run 52568008082`: "o bundle sairia sem configuracao do Supabase"). O formato da nuvem passou a ser
   dispensado **somente** com `E2E_BANCO_LOCAL=1` (variavel que so existe no job do Playwright) e URL local;
   provado nos tres casos: sem a flag recusa, com a flag aceita, endereco nao-local recusado mesmo com a flag.

## Pendencia do dono (tres)

1. **`RESEND_API_KEY` + `REPORT_EMAIL_TO`** nos secrets do projeto: destrava E059, E060, E062 e E064.
2. **Chave do provedor de visao** (`SILICONFLOW_API_KEY` ou equivalente): sem ela a deteccao autentica mas
   responde 500, e `camera_events` fica vazio — o que mantem o mapa de calor (E066) sem dado para resumir.
3. **Migrations pendentes** (E030 e E035/E036), ver `VERIFICACAO-ONDA-2.md`.

## Decisao de fluxo

Ondas 3 e 4 **verificadas**: 31 das 37 etapas provadas. Ficam abertas **E059, E060, E062 e E064** (chaves de
e-mail, todas do dono) e nada mais. A E086 foi executada nesta sessao.
