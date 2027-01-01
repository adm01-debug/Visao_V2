# Scripts

Utility scripts for VIS-O development and operations.

## Available Scripts

| Script                                | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `setup.sh`                            | Initial project setup                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `clean.sh`                            | Clean build artifacts                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `analyze-bundle.sh`                   | Analyze bundle size                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `health-check.sh`                     | Check application health                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `generate-types.sh`                   | Generate TypeScript types from Supabase                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `gen-types-from-db.mjs`               | Gera/atualiza `src/integrations/supabase/types.ts` a partir do banco de producao via gateway MCP (`VISAO_MCP_URL`); dry-run por padrao, so escreve com `--write`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `check-camera-schedules-executor.mjs` | Guardrail do executor de agendamentos de camera: roda `tests/rls/camera-schedules-executor.sql` contra o banco de `SUPABASE_DB_URL` e falha (exit 1) se o arme/desarme por escopo regredir. Exit 3 = banco atrasado (migration nao aplicada), exit 2 = psql ausente, exit 1 = regressao. `npm run db:check:camera-schedules` (estrito, para operacao) e `npm run db:check:camera-schedules:ci` (tolera o exit 3, usado pelo `db:check:all`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `check-cron-jobs-commands.mjs`        | Guardrail dos jobs do pg_cron: confere que os comandos usam `public.edge_function_url(...)` em vez de URL de projeto literal e que os segredos vem do banco. Exit 3 = banco atrasado. `npm run db:check:cron-jobs` (estrito) ou `db:check:cron-jobs:ci` (o CI usa, tolera banco atrasado)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `check-cron-secret-parity.mjs`        | Gate offline do `x-cron-secret`: compara as edges que exigem o header (`assertCronSecret` ou leitura direta) com a lista que a ultima migration grava em `public.edge_function_cron_extra_headers`, e falha (exit 1) se alguma edge protegida ficar de fora. Existe porque uma migration de 2026-12-09 reescreveu a funcao com lista curta e derrubou 11 jobs de cron com 401. `npm run check:cron-secret-parity` (CI)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `check-migrations-from-scratch.mjs`   | Aplica TODAS as migrations em ordem lexica num Postgres **descartavel** (`PG_SCRATCH_URL`, nunca producao) e relata quais falham, com contagem de tabelas e policies ao final. Existe porque migration no repo nao e schema aplicado: em 2026-12-18 havia 466 arquivos e 52 linhas em `schema_migrations`, e um ambiente novo (recuperacao de desastre, preview do Supabase, onboarding) topa com ordenacao e objeto duplicado que producao nunca viu. Separa **erro do repo** de **limitacao do ambiente** (pg_cron/pg_net, privilegio MAINTAIN do PG17+): so o primeiro conta como defeito e entra no `--max-falhas`. Sem `PG_SCRATCH_URL` ou sem `psql`, sai 0 com aviso (nao reprova por falta de ambiente); roda com `--max-falhas=0` (estado medido em 2026-12-18: 463/467, 0 erro do repo, 4 de ambiente, 204 tabelas, 445 policies) e `--json` da o relatorio em JSON. `npm run check:migrations:scratch` |
| `check-migrations-ci.mjs`             | **Portao de CI (E220)**: aplica TODAS as migrations em ordem lexica num Postgres 17 **temporario** de CI e **reprova qualquer falha** (exit 1, sem "pulado" e sem `continue-on-error`). Usa o banco `postgres` do container `supabase/postgres:17` (mesma imagem do CI), prepara o ambiente da plataforma (pg_cron/pg_net/supabase_vault) e o BOOTSTRAP sem dubles de `lib-scratch-db.mjs`. Recusa URL ausente, `*.supabase.co`, banco que nao seja `postgres` ou alvo com tabela de projeto. Roda no job `migrations-from-scratch` de `pr-test-suite.yml` e reprova o `suite-gate` quando nao termina em `success`. `PG_SCRATCH_URL=postgresql://supabase_admin:<senha>@127.0.0.1:<porta>/postgres node scripts/check-migrations-ci.mjs`                                                                                                                                                                         |
| `e2e-banco-local.mjs`                 | Sobe um Supabase **local descartavel** (workdir `supabase/.temp/e2e-local`, project_id `visao-e2e-local`, portas 54531/54532) e aplica ai as migrations, para os testes de tela nao precisarem do projeto de producao — que e o que `tests/e2e/global-setup.ts` usava quando `VITE_SUPABASE_URL` nao apontava para lugar nenhum. Recusa rodar quando `SUPABASE_URL`/`VITE_SUPABASE_URL` aponta para fora do loopback (sai 2, nunca vira 'ok'). Duas migrations ficam de fora num banco novo: `20261203210000` (mexe por `jobid` fixo; a #926 a neutraliza) e `20261208193000` (recria gatilho em `auth.users`, tabela do `supabase_auth_admin`). Medido em 2026-12-29: 474 migrations aplicadas, 214 tabelas em `public`, API e cadastro respondendo 200. `npm run e2e:banco-local`                                                                                                                               |
| `check-critical-path.mjs`             | Guardrail do caminho critico (login, dashboard, camera ao vivo) contra o banco alvo. `npm run db:check:critical-path`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `check-supabase-build-env.mjs`        | Gate de build: resolve as `VITE_SUPABASE_*` como o Vite resolve (arquivos `.env` + `process.env`, com `process.env` ganhando) e falha (exit 1) se `VITE_SUPABASE_URL` ou `VITE_SUPABASE_PUBLISHABLE_KEY` vierem vazias ou com forma invalida. Existe porque o bundle de producao saiu sem elas e o site servia tela branca (`supabaseUrl is required`); o `check-env-contract` confere nome nos arquivos `.env`, nao o valor resolvido. Roda dentro de `npm run build`, antes do `vite build`                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `check-edge-deployed.mjs`             | Gate da ponte cron ? edge: chama cada diretoria de `supabase/functions/` em producao (POST com a chave publicavel de `.env.production`, sobrescrevivel por `SUPABASE_URL`/`SUPABASE_ANON_KEY`) e falha (exit 1) quando alguma tem codigo no repo mas responde 404 `NOT_FOUND` em producao. Existe porque o `pg_cron` conta sucesso quando o `net.http_post` e despachado, mesmo com 404: em 2026-12-13 o `net._http_response` registrava 126 respostas 404 por hora (3.024/dia) enquanto `cron.job_run_details` mostrava 485 execucoes `succeeded` e zero falhas. Exit 2 = nao deu para medir (sem URL/chave, timeout, erro de rede) ? erro de medicao nunca vira `ok`. `npm run db:check:edge-deployed`                                                                                                                                                                                                          |
| `check-edge-config.mjs`               | Gate da declaracao das edges: toda pasta em `supabase/functions/` tem bloco `[functions.<nome>]` com `verify_jwt` no `supabase/config.toml`, e todo bloco tem pasta. Funcao sem bloco volta para `verify_jwt = true` no proximo `supabase functions deploy`, e as edges chamadas sem sessao (webhooks, relatorios do navegador, crons, link publico de evidencia) passam a responder 401. Medido em 2026-12-29: 90 pastas, 90 blocos, 0 divergencia. Com `--api` (e `SUPABASE_ACCESS_TOKEN`) compara o valor declarado com o que vale em producao. Exit 2 = nao deu para medir. `npm run check:edge-config`                                                                                                                                                                                                                                                                                                       |

### `check-edge-version.mjs` — edge publicada atrás do repositório (E098)

`check-edge-deployed` diz se a edge **existe** em produção; esta diz se está
**atualizada**. Compara o `updated_at` de cada função publicada (API de gestão)
com o último commit que tocou a pasta da edge e os `_shared` que ela importa.

```bash
export SUPABASE_ACCESS_TOKEN=...   # ver docs/runbooks/DeployEdgeFunctions.md
npm run db:check:edge-version
npm run db:check:edge-version -- --json
```

Exit `1` com edge atrasada ou `verify_jwt` divergente do `supabase/config.toml`,
exit `2` quando não dá para medir (sem token, sem git, erro de rede).
Não publica nada e nunca imprime o token.

### Gates de banco (`npm run db:check:*`)

Cada guard `scripts/check-*.mjs` valida um contrato do banco real (o apontado por `SUPABASE_DB_URL`) rodando
a suite correspondente em `tests/rls/` dentro de uma transacao que termina em `ROLLBACK`.

| Comando                     | O que valida                                                                                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `db:check:cron-jobs`        | Comandos dos 11 jobs nomeados do `pg_cron`: URL e cabecalhos por helper, nenhum segredo literal no comando (o CI roda a variante `:ci`, que tolera banco atrasado) |
| `db:check:camera-schedules` | Executor de agenda de cameras (detalhe em `docs/agentes/banco.md`)                                                                                                 |
| `db:check:all`              | Todos os gates, na ordem em que o CI (`db-guardrails`) espera                                                                                                      |

Registro: todo script novo em `scripts/` precisa de uma entrada em `scripts/automation.config.json`
(`npm run automation -- doctor --static` reprova o PR sem ela).

## Guardrails de banco (`npm run db:check:*`)

Os `scripts/check-*.mjs` (e alguns `.ts`) não são utilitários de build: são
guardrails que rodam SQL contra um Postgres real via `SUPABASE_DB_URL` e
**falham** quando um invariante de segurança ou de integridade deixa de valer.
Rodam no job "Guardrails de banco" do CI e localmente pelo npm:

| Alvo npm                  | Script                          | Invariante                                                                                                             |
| ------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `db:check:delete-account` | `check-delete-account-lgpd.mjs` | `delete_user_data(uuid)` apaga o titular, preserva a trilha de silenciamentos anonimizada e libera `auth.users` (LGPD) |
| `db:check:definer`        | `check-definer-exposure.mjs`    | `SECURITY DEFINER` sem `search_path` fixo / exposto a `anon`                                                           |
| `db:check:drift`          | `check-schema-drift.mjs`        | Função do histórico ausente no banco, recriada sem `search_path` fixo, ou que perdeu `SECURITY DEFINER`                |
| `db:check:rls`            | `check-rls-exposure.mjs`        | Tabela com RLS desligada ou política permissiva em `public`                                                            |
| `db:check:dba`            | `check-dba-privileges.mjs`      | Privilégio de DBA concedido a role de aplicação                                                                        |

Um guardrail novo só entra em `package.json` **e** nesta tabela. Ele precisa
funcionar em transação com `ROLLBACK` (não deixa resíduo no banco alvo).

## Guardrails de banco (`npm run db:check:*`)

Os `scripts/check-*.mjs` (e alguns `.ts`) não são utilitários de build: são
guardrails que rodam SQL contra um Postgres real via `SUPABASE_DB_URL` e
**falham** quando um invariante de segurança ou de integridade deixa de valer.
Rodam no job "Guardrails de banco" do CI e localmente pelo npm:

| Alvo npm                   | Script                             | Invariante                                                                                                                  |
| -------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `db:check:delete-account`  | `check-delete-account-lgpd.mjs`    | `delete_user_data(uuid)` apaga o titular, preserva a trilha de silenciamentos anonimizada e libera `auth.users` (LGPD)      |
| `db:check:settings-backup` | `check-settings-backup-import.mjs` | `import_settings_backup(jsonb, text)` persiste câmeras/zonas/regras/notificações, mantém os pares câmera↔zona e não duplica |
| `db:check:definer`         | `check-definer-exposure.mjs`       | `SECURITY DEFINER` sem `search_path` fixo / exposto a `anon`                                                                |
| `db:check:rls`             | `check-rls-exposure.mjs`           | Tabela com RLS desligada ou política permissiva em `public`                                                                 |
| `db:check:dba`             | `check-dba-privileges.mjs`         | Privilégio de DBA concedido a role de aplicação                                                                             |

## Prova de permissão em banco descartável (`test:rls:scratch`)

Roda `tests/rls/*.sql` num Postgres descartável montado a partir das migrations
do repositório, em vez de depender do banco de produção.

```bash
npm run test:rls:scratch                 # usa PG_SCRATCH_URL
npm run test:rls:scratch -- --json       # saída legível por máquina
```

Variáveis:

| Variável         | Papel                                         |
| ---------------- | --------------------------------------------- |
| `PG_SCRATCH_URL` | URL do banco descartável (obrigatória)        |
| `PGPASSWORD`     | senha do usuário da URL, quando não vier nela |

Recusa explicitamente (exit 2) URL de produção (`*.supabase.co`), banco sem
migration aplicada e migration do repo com erro de sintaxe — sem isso a suíte
verde não provaria nada. `scripts/lib-scratch-db.mjs` é o módulo comum de
montagem/derrubada reaproveitado por `check-migrations-from-scratch.mjs`.

Existem suítes que só passam no Cloud (papel admin real, GRANT aplicado pela
plataforma, fuso IANA completo da imagem, pgTAP). Elas são **puladas com motivo
impresso**, nunca contadas como aprovadas.

Um guardrail novo só entra em `package.json` **e** nesta tabela. Ele precisa
funcionar em transação com `ROLLBACK` (não deixa resíduo no banco alvo) e
reportar **exit 3** quando o banco alvo ainda não tem a migration da PR aplicada
(evita confundir "banco atrasado" com "regressão de código").

## Usage

```bash
# Make executable
chmod +x scripts/*.sh

# Run script
./scripts/setup.sh
```

## Adding New Scripts

1. Create script in `scripts/` directory
2. Add shebang (`#!/bin/bash`)
3. Make executable
4. Document in this README
