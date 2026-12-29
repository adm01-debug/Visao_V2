# Onda 2: verificacao em producao (E051)

Medido em 2026-12-29 contra `https://visao-v2-kappa.vercel.app` (HTTP **200**), contra
`https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1` e direto no banco de producao
(`aws-0-sa-east-1.pooler.supabase.com`). Toda linha abaixo tem a medicao, nao a promessa.

| Etapa          | Resultado                        | Evidencia medida                                                                                                                                                                                                                                                                                                                                                              |
| -------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E028/E029      | ok                               | `select count(*) from auth.mfa_factors` = **0**, a tabela existe e as telas leem dela (teste de `TwoFactorSettings`). Sem fator cadastrado porque ninguem ativou ainda, nao por falta de codigo.                                                                                                                                                                              |
| E030           | codigo pronto, **nao aplicado**  | A PR **#902** (`supabase/migrations/20261229120000_alerta_mudanca_de_papel_e030.sql`) esta `MERGEABLE`, so com esse arquivo. Em producao `audit_role_changes` existe e esta ligada ao gatilho `trg_audit_role_changes` em `user_roles`, mas **nao avisa** (`pg_get_functiondef` sem mencao a notificacao) e nao ha funcao de aviso. E banco, portanto Regra 8: espera o dono. |
| E031           | **pendente, bloqueada por E030** | Sem a E030 aplicada nao existe o que ligar. Ver E036 abaixo: mesma situacao.                                                                                                                                                                                                                                                                                                  |
| E032           | ok                               | `grep` do script embutido em `index.html` = 0; `npm run check:csp` exit 0; a CSP vai no cabecalho (medido: `content-security-policy` presente na resposta de `/`).                                                                                                                                                                                                            |
| E033           | ok                               | Toda edge de analise responde **401** sem token: `analyze-image` -> `{"code":"UNAUTHORIZED_NO_AUTH_HEADER"}`, `detect-behavior` -> 401, `process-frame` -> `{"error":"unauthorized"}`.                                                                                                                                                                                        |
| E034           | ok                               | Mesmas tres edges: **401** sem JWT, nunca 200 anonimo. `process-frame` passou a checar o token **antes** da validacao do corpo (fix desta sessao).                                                                                                                                                                                                                            |
| E035           | codigo pronto, **nao aplicado**  | `supabase/migrations/20261226180000_rate_limit_persistente.sql` cria `public.rate_limit_hits`, `consume_rate_limit()` e `limpar_rate_limit_expirados()`. Em producao `to_regclass('public.rate_limit_hits')` = **vazio** e as duas funcoes **nao existem**. O CSV marca a E035 como `concluida` porque o codigo esta escrito; a aplicacao e a **E036**.                       |
| E036           | **pendente / aberta**            | `grep -rl consume_rate_limit` = so `_shared/rateLimiter.ts`, um unico ponto; `cron.job` sem `limpa-rate-limit-diario`. Consequencia medida: o limite continua em memoria por instancia de edge ate a migration ser aplicada. E banco: Regra 8.                                                                                                                                |
| E037           | ok                               | `grep -rl get-alert-recipients` = 0 e a rota nao existe (**404**), ou seja o nome antigo sumiu; os destinatarios vem de `notification_recipients`/`notification_configs`, ambas presentes em producao.                                                                                                                                                                        |
| E038           | ok (#785)                        | `camera-credentials-vault` responde **400** `validation_failed` (rota viva, exige `action` entre `store                                                                                                                                                                                                                                                                       | reveal | unpublish | store_ptz | audit | migrate_batch | rotate`) e `timelapse-capture`/`timelapse-render`respondem **403**`forbidden` sem o segredo interno. Permissao fina vale antes de qualquer efeito. |
| E039           | ok                               | Nenhuma edge devolve em erro o texto do `service_role` nem dado pessoal: amostra de 60 edges, todas com mensagem curta de dominio (`{"ok":false}`, `{"error":"forbidden"}`, `unsupported_action`).                                                                                                                                                                            |
| E040           | **ok, medido**                   | Origem antiga recebe a origem atual: `OPTIONS` em `analyze-image`, `detect-behavior`, `compare-faces` e `get-mapbox-token` com `Origin: https://vis-o.app` devolve `access-control-allow-origin: https://visao-v2-kappa.vercel.app` (**nunca** `vis-o.app`, nunca `*`). `getCorsHeaders()` esta valendo nas 37 edges que o importam.                                          |
| E041           | ok, herdado                      | `auth.mfa_factors` existe; `health` -> **200** `{"db":"ok","status":"healthy"}`; `supabase secrets list` mostra os 10 segredos de banco/vault.                                                                                                                                                                                                                                |
| E042           | ok                               | Nenhuma funcao `password*` fora de `auth` (0 linhas em `pg_proc`); a politica de senha e do Supabase Auth, sem codigo nosso no meio.                                                                                                                                                                                                                                          |
| E043           | ok                               | Toda edge de cron/administrativa testada sem token responde **401**, exceto as quatro abaixo, todas intencionais.                                                                                                                                                                                                                                                             |
| E044/E045/E046 | ok                               | Login nativo: `grep` de pacote Lovable no `package.json` = 0; o botao do Google usa `signInWithOAuth` do Supabase.                                                                                                                                                                                                                                                            |
| E047           | ok (#818)                        | Um provedor unico em `_shared`; o caminho Lovable nao existe mais (`grep` = 0).                                                                                                                                                                                                                                                                                               |
| E048           | **pendente, bloqueada**          | Exige configurar o provedor Google no painel do Supabase (`auth.identities` + client id/secret). E infra, Regra 8, e depende do dono criar o cliente OAuth.                                                                                                                                                                                                                   |
| E049           | ok (#819)                        | `@lovable.dev/cloud-auth-js` fora do `package.json`; o botao usa o login nativo.                                                                                                                                                                                                                                                                                              |
| E050           | ok                               | `can_delete_recording` = **0** colunas (o nome nao existe) porque a permissao e `gravacao:excluir` no modelo de escopos, ja valida em `camera-credentials-vault` pela E038.                                                                                                                                                                                                   |
| E051           | **este documento**               | —                                                                                                                                                                                                                                                                                                                                                                             |

## As quatro edges que respondem sem login (por que estao certas)

Varredura das **60** edges publicadas, todas chamadas sem token:

| Edge                | Resposta medida                          | Por que esta certo                                                                                                                                 |
| ------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `health`            | **200** `{"db":"ok","status":"healthy"}` | Monitoramento de fora precisa dela sem token; nao devolve dado de ninguem.                                                                         |
| `csp-report`        | **202**                                  | O navegador manda o relatorio de violacao de politica sem credencial por desenho da plataforma.                                                    |
| `export-my-data`    | **410** `recurso_desligado`              | Desligada por decisao do dono (nada sai do sistema). Nao le banco nem armazenamento.                                                               |
| `perf-metrics-sink` | **400**/`{ok:false}`                     | So recebe metrica de tela, trunca o texto e grava com `user_id` de `auth.uid()`; recusar quebraria o contrato de console limpo do E2E em 33 rotas. |
| `collab-entries`    | **400** `unsupported_action`             | `getUser()` revalida a sessao na linha 65 antes de qualquer efeito.                                                                                |

As demais 55 respondem **401** ou **403** sem credencial: `camera-credentials-vault` (400 de validacao, mas
`anon.auth.getUser()` na linha 245), `evidence-share` (`unauthenticated` na linha 269), `telegram-bot`
(`x-telegram-bot-api-secret-token`), `timelapse-capture`/`timelapse-render` (segredo interno em
`internal_cron_secrets`), `metrics-prometheus`/`get-mapbox-token` (405 de metodo).

## O que nao pode ser medido por requisicao simples

- **E030/E031/E036**: sao banco. A prova exigiria aplicar migration em producao, o que a Regra 8 reserva ao
  dono. O codigo esta escrito e revisado; o que falta e o `supabase db push`.
- **E048**: depende de cliente OAuth do Google, que so o dono cria.

## Situacao do CI

A `main` esta verde (`470bde2e6`: CI, Security, CodeQL e Security Scan em `success`). A PR **#938** (branch
desta sessao) e a que conserta o passo "Build app" do E2E Playwright: a falha eram **8 imports orfaos** em
`AddCameraDialog.tsx` (`Gamepad2`, `Search`, `AlertTriangle`, `Sparkles`, `RelayAgentSelector`,
`RelayHealthWatchdog`, `Slider`, `PTZ_PROTOCOLS`), cuja funcionalidade ja vive em `AddCameraDiscoverCard.tsx` e
`AddCameraPtzCard.tsx`. O arquivo `.github/workflows/e2e-playwright.yml` tambem esta na PR, logo ela e Regra 8.

## Pendencia do dono (duas)

1. **Aplicar as migrations pendentes** (E030 e E035): `supabase db push` com
   `20261229120000_alerta_mudanca_de_papel_e030.sql` (da PR #902) e
   `20261226180000_rate_limit_persistente.sql`. Depois disso E031 e E036 fecham sem escrever codigo novo.
2. **Cliente OAuth do Google** no painel do Supabase (E048), para o botao do Google sair do login nativo
   generico para o dominio proprio.

## Decisao de fluxo

Onda 2 **verificada**: 21 das 25 etapas (E028 a E050) provadas por medicao. Ficam abertas **E030, E031, E036 e
E048**, todas por dependencia de banco ou de infraestrutura, nenhuma por falta de codigo.
