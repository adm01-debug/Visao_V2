# Onda 4: Peças prontas e soltas (parte 2 de 2)

### E081 — Apagar 3 módulos sem uso de src/lib, os índices sem importador e corrigir o guia de tipos

- **Rastreio:** N-399, N-430, N-435, OBS-15-05, N-434, OBS-A3-03
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E079, E080, E082, E083
- **Objetivo de negócio:** Menos código falso para agentes lerem e menos teste rodando sobre o que não existe no app.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Pelo grafo a partir de `src/main.tsx`, estão fora do app e em B ou C de docs/estado/15: `cacheUtils.ts`, `resilience.ts` e `fetcher.ts`, com 3 testes só deles, e 10 `index.ts` que só reexportam, como `components/ui/index.ts`. `docs/TYPES.md:38` lista valores de AlertType que não existem; o real está em `src/types/surveillance.ts:1`.
- **Escopo, fazer:**
  1. Apagar os 3 módulos e os testes `cacheUtils.test.ts`, `cacheUtilsLru.test.ts` e `resilience.test.ts`.
  2. Apagar os 10 `index.ts` listados, provando cada um com grep antes, e rodar node `--test` `scripts/ai-context/gerar.unit.mjs`, que cita `components/ui/index.ts`.
  3. Corrigir as citações em `src/lib/README.md:16`, `src/components/widgets/README.md:36` e `docs/CODE_EXAMPLES.md:97`.
  4. Reescrever `docs/TYPES.md` só com o que existe em `src/types/*.ts` e Tables<"..."> de `src/integrations/supabase/types.ts`.
- **Escopo, NÃO fazer:** Não apagar nada da categoria D de docs/estado/15, o que inclui os `.d.ts` de src/types e as regras de src/lib; não apagar `sidebar/components/index.ts`, que está vivo.
- **Arquivos/objetos:** `src/lib/cacheUtils.ts`, `src/lib/resilience.ts`, `src/lib/fetcher.ts`, `src/lib/__tests__/cacheUtils.test.ts`, `src/lib/__tests__/cacheUtilsLru.test.ts`, `src/lib/__tests__/resilience.test.ts`, `src/components/dashboard/index.ts`, `src/components/settings/index.ts`, `src/components/sidebar/index.ts`, `src/components/sidebar/config/index.ts`, `src/components/sidebar/hooks/index.ts`, `src/components/ui/index.ts`, `src/components/widgets/index.ts`, `src/data/index.ts`, `src/integrations/supabase/index.ts`, `docs/TYPES.md`, `docs/CODE_EXAMPLES.md`, `src/lib/README.md`, `src/components/widgets/README.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` de 27/12/2026: os 3 módulos e os 9 índices estavam parados, sem importador
  - [x] `node --test scripts/ai-context/gerar.unit.mjs` → 17/17 (o fixture sintético do gerar.unit.mjs não depende de `src/components/ui/index.ts` real)
  - [x] `npm run type-check:strict` → sai 0 (E081, 27/12/2026)
  - [x] `npx vitest run src/lib src/__tests__/lib` → 152 arquivos, 1685/1685
  - [x] `grep -rnE "lib/(cacheUtils|resilience|fetcher)" src docs/CODE_EXAMPLES.md` → 0 linhas
  - [x] `grep -nE "blacklist'|ppe_missing|rtsp_url" docs/TYPES.md` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [ ] Inventário atualizado: N-399, N-430, N-435, OBS-15-05, N-434 → resolvido (E081)
  - [ ] Inventário atualizado: OBS-A3-03 → parcial, fecha em E174
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; os arquivos voltam do histórico.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E082 — Remover 7 pastas de componente duplicado, a tela antiga de aviso e as peças soltas

- **Rastreio:** OBS-15-02, OBS-15-03
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E080, E081, E083, E084
- **Objetivo de negócio:** Menos cópia parecida no código: quem corrige um botão ou aba mexe no arquivo que o cliente vê.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Sem importador no app pelo grafo de 25/12: as pastas skeleton, switch, tabs, textarea, thumbnail, timeago e tooltip de src/components (14 arquivos), `NotificationConfig.tsx` (só estado local), `clips/ClipCard.tsx` e mais 8 peças. As versões vivas estão em components/ui, skeletons, common, NotificationSettingsPage e recordings/ClipCard. Equivalentes em docs/estado/15 §6.
- **Escopo, fazer:**
  1. Refazer o grep de importador de cada pasta e arquivo em src, scripts, tests e .storybook; achou uso, tirar da lista.
  2. Apagar as 7 pastas e os arquivos listados, com as pastas que ficarem vazias.
  3. Ajustar as menções em `src/hooks/README.md` e a coluna Destino de `docs/estado/15-ORFAOS-2026-12-17.md`.
- **Escopo, NÃO fazer:** Não apagar nada da categoria D, nem `analyticsConstants.ts` (o plano de design usa) nem `src/lib/accessibility.ts` (o teste de contraste vai usar); não mexer em components/ui, common, skeletons, notification-settings e recordings.
- **Arquivos/objetos:** `src/components/skeleton/`, `src/components/switch/`, `src/components/tabs/`, `src/components/textarea/`, `src/components/thumbnail/`, `src/components/timeago/`, `src/components/tooltip/`, `src/components/NotificationConfig.tsx`, `src/components/notifications/notificationHelpers.ts`, `src/components/clips/ClipCard.tsx`, `src/components/clips/clipConstants.ts`, `src/types/clips.ts`, `src/components/ui/motion/motionVariants.ts`, `src/hooks/settings/types.ts`, `src/hooks/global-streaming/streamingTypes.ts`, `docs/estado/15-ORFAOS-2026-12-17.md`
- **Checklist de conclusão:**
  - [x] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [x] `ls -d src/components/{skeleton,switch,tabs,textarea,thumbnail,timeago,tooltip}` → nenhuma existe
  - [x] `grep -rnE "components/NotificationConfig'|notificationHelpers|clipConstants|types/clips|motionVariants|streamingTypes" src --include=*.ts --include=*.tsx` → 0 linhas
  - [x] `npm run type-check:strict` → sai 0
  - [x] `npm run test -- --run` → 0 falhas
  - [~] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [~] Publicação da Vercel READY no sha do merge → id registrado
  - [~] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [x] Inventário atualizado: OBS-15-02, OBS-15-03 → resolvido (E082)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E083 — Apagar nx, turbo, pnpm-workspace e as configurações do Renovate

- **Rastreio:** N-313
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E081, E082, E084, E085
- **Objetivo de negócio:** Remove configuração falsa, inclusive a que aprovaria atualização sozinha se o Renovate fosse instalado.
- **Tipo:** limpeza · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `nx.json`, `turbo.json` e `pnpm-workspace.yaml` descrevem monorepo com pastas inexistentes; nenhum dos pacotes está no `package.json`. `renovate.json` e `.github/renovate.json` divergem e têm automerge ligado; quem abre PR é o Dependabot (`.github/dependabot.yml`). `lighthouse-budgets.json` passou a ser usado e fica.
- **Escopo, fazer:**
  1. Apagar `nx.json`, `turbo.json`, `pnpm-workspace.yaml`, `renovate.json` e `.github/renovate.json`.
  2. Conferir `scripts/regras_negocio/generate.py:300`, que só descreve `turbo.json` e `nx.json` se existirem.
  3. Rodar npm ci e build a partir de clone limpo.
- **Escopo, NÃO fazer:** Não apagar `lighthouse-budgets.json`, Makefile nem `dependabot.yml`.
- **Arquivos/objetos:** `nx.json`, `turbo.json`, `pnpm-workspace.yaml`, `renovate.json`, `.github/renovate.json`
- **Checklist de conclusão:**
  - [x] `ls nx.json turbo.json pnpm-workspace.yaml renovate.json .github/renovate.json` → nenhum existe
  - [x] `npm ci --ignore-scripts && npm run build` → exit 0
  - [x] `npm run check:lockfile-parity` → exit 0
  - [~] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [~] Publicação da Vercel READY no sha do merge → id registrado
  - [~] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [x] Inventário atualizado: N-313 → resolvido (E083)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E084 — Remover o analytics vazio, o errorTracking e as feature flags que nada lê

- **Rastreio:** N-315, N-333, N-334, N-255
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E082, E083, E085, E086
- **Objetivo de negócio:** O código para de sugerir que uso e erros estão sendo medidos por algo que não faz nada.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D32 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/lib/analytics.ts:6-14` tem trackEvent vazio, usado só por `useRouteCLS.ts:15,30`. `src/lib/errorTracking.ts` só tem teste como consumidor (docs/estado/15, categoria C). `featureFlags.test.ts:6` testa uma classe que só existe no teste. `VITE_SENTRY_DSN`, `VITE_ENABLE_ANALYTICS`, `VITE_ENABLE_ERROR_TRACKING` e `VITE_ENABLED_FEATURES` não são lidas em src. O erro real vai por `errorReporter.ts`.
- **Escopo, fazer:**
  1. Apagar `analytics.ts`, `errorTracking.ts` e os testes analytics, errorTracking e featureFlags; tirar a chamada de `useRouteCLS.ts`.
  2. Tirar as 4 variáveis dos `.env` versionados e de `src/types/env.d.ts`.
  3. Atualizar `src/lib/README.md:16`, `src/utils/README.md:18` e a linha de `featureFlags.ts` em `docs/V20_IMPLEMENTATION.md`.
- **Escopo, NÃO fazer:** Não tocar na pasta src/lib/analytics/ (periodComparison, dwellTracker), que tem regras vivas; não criar sistema de flags.
- **Arquivos/objetos:** `src/lib/analytics.ts`, `src/lib/errorTracking.ts`, `src/test/lib/analytics.test.ts`, `src/test/lib/errorTracking.test.ts`, `src/hooks/useRouteCLS.ts`, `src/types/env.d.ts`, `.env.development`, `.env.production`, `.env.example`, `src/lib/README.md`, `src/utils/README.md`, `src/test/lib/featureFlags.test.ts`, `docs/V20_IMPLEMENTATION.md`
- **Checklist de conclusão:**
  - [x] 🔄 Reconferido em 27/12/2026 na `main`: `analytics.ts` (trackEvent no-op), `errorTracking.ts` (só o teste consumia), `featureFlags.test.ts` (classe só no teste) e as 4 vars sem leitor seguiam vivos
  - [ ] Resposta de D32 registrada em `decisoes.md` — em aberto; seguido o caminho seguro (A)
  - [x] `grep -rnE "from '@/lib/(analytics|errorTracking)'" src` → 0 linhas
  - [x] `grep -rnE "VITE_(SENTRY_DSN|ENABLE_ANALYTICS|ENABLE_ERROR_TRACKING|ENABLED_FEATURES)" src .env*` → 0 linhas
  - [x] `npm run check:env-contract && npm run type-check:strict` → exit 0
  - [x] `npx vitest run src/lib/analytics src/hooks/__tests__/useRouteCLS.test.tsx` → 15/15 (src/lib/analytics é outro módulo: comparação de período, intocado)
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [ ] Inventário atualizado: N-315, N-333, N-334, N-255 → resolvido (E084)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E085 — Aposentar as edges sem uso check-ip e fleet-health e o que sobrou delas

- **Rastreio:** N-133, N-161, N-162, N-298
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E083, E084, E086, E087
- **Objetivo de negócio:** Menos portas abertas e nenhum guia prometendo uma trava de IP que não existe.
- **Tipo:** limpeza · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D29 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** check-ip não tem chamador; a parte do navegador já foi apagada. fleet-health (197 linhas) também não tem chamador e exige login de usuário, enquanto a API com chave já existe em public-api. getClientIP em `src/lib/ipUtils.ts:86` não é usado por ninguém.
- **Escopo, fazer:**
  1. Apagar supabase/functions/check-ip e, se a decisão for B, fleet-health com o bloco do `config.toml`.
  2. Apagar getClientIP, `src/middleware/README.md` e `docs/SECURITY-IP-WHITELIST.md`; limpar as menções em `src/config/README.md`, `supabase/README.md` e nos guias de edge.
  3. Remover `ADMIN_IPS`, `TRUSTED_IPS` e `BLOCKED_IPS` de docs/estado/11.
  4. Após o merge, supabase functions delete de cada uma.
- **Escopo, NÃO fazer:** Não apagar isPrivateIP e as demais funções de `ipUtils.ts`, que estão em uso.
- **Arquivos/objetos:** `supabase/functions/check-ip/index.ts`, `supabase/functions/fleet-health/index.ts`, `supabase/config.toml`, `src/lib/ipUtils.ts`, `src/middleware/README.md`, `src/config/README.md`, `docs/SECURITY-IP-WHITELIST.md`, `docs/EDGE_FUNCTIONS.md`, `docs/EDGE-FUNCTIONS.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D29 registrada em `decisoes.md`
  - [ ] `ls supabase/functions/check-ip` → não existe
  - [ ] `grep -rn "getClientIP\|ipWhitelist" src docs/*.md` → 0 linhas fora de inventários antigos
  - [ ] `npx vitest run src/test/lib/ipUtils.test.ts` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: OPTIONS em functions/v1/check-ip → 404
  - [ ] Inventário atualizado: N-133, N-161, N-162, N-298 → resolvido (E085)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Restaurar a pasta pelo git e republicar a edge.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E086 — Apagar as configurações de Kubernetes e das 8 plataformas que nunca publicaram

- **Rastreio:** N-308, N-311
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E083, E084, E085, E087
- **Objetivo de negócio:** Um só caminho de publicação: ninguém perde tempo com alvo que subiria quebrado.
- **Tipo:** limpeza · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D02, D02 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Só a Vercel publica. Na raiz há `netlify.toml`, `render.yaml`, `app.yaml`, `fly.toml`, `heroku.yml`, Procfile, `railway.json` e `cloudflare.json`, vários com defeito (fly na porta 80, imagem na 8080). k8s/ tem 6 manifestos com a imagem vis-o:latest, que nenhum workflow constrói, e `k8s-deploy.yml` só builda com || true. Não há cluster registrado na auditoria.
- **Escopo, fazer:**
  1. Apagar os 8 arquivos, `public/_redirects`, a pasta k8s/ e `.github/workflows/k8s-deploy.yml`.
  2. Manter `public/_headers`: `scripts/check-csp-allowlist.mjs:70` lê esse arquivo no gate de CSP.
  3. Atualizar `docs/agentes/deploy-infra.md`, `docs/agentes/mapa-repo.md:32` e as menções em `AGENTS.md:36` e :113-116.
  4. Tirar Kubernetes e as plataformas de `DEPLOYMENT.md` (raiz), `docs/DEPLOY_ADVANCED.md`, `docs/SCALING.md` e `.github/README.md`.
- **Escopo, NÃO fazer:** Não apagar Dockerfile, `docker-compose.yml`, `vercel.json` nem docker/ (MediaMTX em Swarm), que é usado para o vídeo.
- **Arquivos/objetos:** `netlify.toml`, `render.yaml`, `app.yaml`, `fly.toml`, `heroku.yml`, Procfile, `railway.json`, `cloudflare.json`, `public/_redirects`, `docs/agentes/deploy-infra.md`, `AGENTS.md`, `k8s/`, `.github/workflows/k8s-deploy.yml`, `DEPLOYMENT.md`, `docs/DEPLOY_ADVANCED.md`, `docs/SCALING.md`, `docs/agentes/mapa-repo.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D02, D02 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `ls netlify.toml render.yaml app.yaml fly.toml heroku.yml Procfile railway.json cloudflare.json k8s` → nenhum existe
  - [ ] `npm run check:csp && npm run build` → exit 0
  - [ ] `grep -rln "kubectl" DEPLOYMENT.md docs/DEPLOY_ADVANCED.md docs/SCALING.md docs/agentes` → 0 arquivos
  - [ ] `node scripts/ci/check-agents-md-integrity.mjs` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: o deploy da Vercel do commit fica READY e uma rota interna aberta direto na URL carrega
  - [ ] Inventário atualizado: N-308, N-311 → resolvido (E086)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR devolve os arquivos.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E087 — Remover o Storybook e o workflow que finge publicar no Chromatic

- **Rastreio:** N-386, N-387, N-404
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E083, E084, E085, E086
- **Objetivo de negócio:** Fim da manutenção de um catálogo visual que ninguém abre e de um selo verde que não mede nada.
- **Tipo:** limpeza · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D16 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** O pacote voltou a compilar em 10/12, mas há só 16 stories (14 em `components/widgets/`, 2 delas de componentes mortos) e nenhuma em `ui/`. `chromatic.yml` roda `npm install || true`, `npm run build || true` e escreve "✅ Chromatic completed". O Dependabot atualiza 4 pacotes à toa. R3 porque apaga workflow.
- **Escopo, fazer:**
  1. Apagar `.storybook/`, os 16 `*.stories.tsx`, os 4 pacotes `storybook`/`@storybook/*` e os scripts `storybook` e `build-storybook`, com os dois lockfiles.
  2. Apagar `.github/workflows/chromatic.yml` e o serviço `storybook` de `docker-compose.dev.yml:20-30`.
  3. Remover `docs/STORYBOOK.md` e as citações em `docs/COMPONENTS.md`, `COMPONENTS_CATALOG.md`, `ACCESSIBILITY.md`, `knip.json` e `.github/dependabot.yml`.
- **Escopo, NÃO fazer:** Não apagar os componentes de `widgets/` que o painel usa; não escrever stories novas.
- **Arquivos/objetos:** `.storybook/main.ts`, `.storybook/preview.ts`, `.github/workflows/chromatic.yml`, `docker-compose.dev.yml`, `docs/STORYBOOK.md`, `package.json`, `package-lock.json`, `bun.lock`, `knip.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D16 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `git ls-files | grep -ciE 'stories|storybook'` → 0
  - [ ] `grep -n storybook package.json docker-compose.dev.yml` → 0 linhas
  - [ ] `node scripts/check-lockfile-parity.mjs` → código 0
  - [ ] `npm run build` → conclui com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [ ] Inventário atualizado: N-386, N-387, N-404 → resolvido (E087)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; tudo volta do histórico.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E088 — Verificar a onda 4 no sistema em produção

- **Rastreio:** IDs das etapas E072 a E087 (36 itens, ver a matriz)
- **Onda / ordem:** Onda 4 · depois de E072 a E087 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Cada peça construída e não usada é ligada ou removida.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a onda 4. O texto "Em produção" de cada etapa é o que precisa ser visto funcionando, junto, na mesma versão do site.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção contém o merge de todas as etapas concluídas da onda (sha da Vercel e versão das edges).
  2. Repetir o item "Em produção" de: E072, E073, E074, E075, E076, E077, E079, E080, E085, E086.
  3. Para cada falha, reabrir a etapa de origem com a evidência; etapa sem decisão do dono fica ⛔ com o número da decisão.
- **Escopo, NÃO fazer:** Não corrigir nada aqui e não gravar dado de teste em produção além do que cada etapa já autoriza.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] Tabela com 10 linhas (uma por etapa da lista) → cada uma com "ok" e evidência, ou ⛔ e motivo
  - [ ] `gh run list --branch main --limit 5` → 0 falhas nos dois checks obrigatórios
  - [ ] Coluna status do CSV preenchida para todas as etapas da onda → 0 vazias
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer: só leitura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
