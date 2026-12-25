# Onda 4: Peças prontas e soltas (parte 1 de 2)

Cada peça construída e não usada é ligada ou removida. Etapas E072 a E088. Só começa com a onda 3 fechada; etapa ⛔ por decisão não segura as outras.

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E075 --> E076
  E022 --> E077
  E076 --> E088
  E077 --> E088
  livres["Sem dependência entre si: E072, E073, E074, E078, E079, E080, E081, E082, E083, E084, E085, E086, E087"] --> E088
```

### E072 — Apagar o painel antigo, os widgets alternativos e a grade de câmera que nenhuma tela usa

- **Rastreio:** N-247, N-259, N-002, N-011, OBS-15-04
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E073, E074, E075, E076
- **Objetivo de negócio:** Quem mexe no painel edita o arquivo certo, sem cópia antiga para confundir.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O /dashboard usa `pages/DashboardV2.tsx` com WidgetBoard. Ficaram fora do app, em 25/12: 8 arquivos de components/dashboard, `CameraLayoutControls.tsx`, a `CameraCard.tsx` da raiz, 5 de components/widgets e `cameras/EnhancedCameraGrid.tsx`. docs/estado/15 os classifica como B ou C. Alguns têm story, e DashboardCameraGrid tem teste em `controlesInertes.test.tsx`.
- **Escopo, fazer:**
  1. Confirmar com grep que cada arquivo listado só é citado por outro da lista, story ou teste; achou uso, tirar da lista.
  2. Apagar os arquivos, as stories EnhancedWidgetCatalog, EnhancedWidgets e EnhancedCameraGrid e o bloco DashboardCameraGrid de `controlesInertes.test.tsx`; tirar o export de `cameras/index.ts`.
  3. Atualizar `src/components/widgets/README.md` e a coluna Destino de `docs/estado/15-ORFAOS-2026-12-17.md`.
  4. Avisar em `docs/auditoria-design/PLANO-150.md` que DashboardAlerts e StreamCameraCard saíram.
- **Escopo, NÃO fazer:** Não apagar EventSimulator, CameraStreamCard, SettingsSheet, WidgetBoard, WidgetLayoutConfig, DashboardTypes nem `GRID_CLASSES` (`cameras/types.ts`): estão vivos.
- **Arquivos/objetos:** `src/components/dashboard/DashboardAlerts.tsx`, `src/components/dashboard/DashboardCameraGrid.tsx`, `src/components/dashboard/DashboardControlsBar.tsx`, `src/components/dashboard/DashboardSkeleton.tsx`, `src/components/dashboard/DashboardStats.tsx`, `src/components/dashboard/StreamCameraCard.tsx`, `src/components/dashboard/types.ts`, `src/components/CameraLayoutControls.tsx`, `src/components/CameraCard.tsx`, `src/components/widgets/EnhancedWidget*.tsx` (3 arquivos e 2 stories), `src/components/widgets/MiniChart.tsx`, `src/components/widgets/StatCard.tsx`, `src/components/cameras/EnhancedCameraGrid.tsx`, `src/components/cameras/EnhancedCameraGrid.stories.tsx`, `src/components/cameras/index.ts`, `src/__tests__/components/controlesInertes.test.tsx`, `docs/estado/15-ORFAOS-2026-12-17.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `ls src/components/dashboard/DashboardAlerts.tsx src/components/widgets/MiniChart.tsx src/components/cameras/EnhancedCameraGrid.tsx` → nenhum existe
  - [ ] `grep -rn "EnhancedCameraGrid" src` → 0 linhas
  - [ ] `npm run type-check:strict` → sai 0
  - [ ] `npx vitest run src/__tests__/components src/components/widgets src/pages/__tests__/CamerasPage.monitorGroups.test.tsx` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: o /dashboard abre com câmeras, alertas e painel personalizado como antes
  - [ ] Inventário atualizado: N-259, N-002, N-011, OBS-15-04 → resolvido (E072)
  - [ ] Inventário atualizado: N-247 → parcial, fecha em E076
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E073 — Fazer o alto contraste ligar sozinho para quem pediu isso no sistema

- **Rastreio:** OBS-A3-01
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E072, E074, E075, E076
- **Objetivo de negócio:** Quem usa alto contraste no computador ou celular recebe o tema certo na primeira visita.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/contexts/ThemeProvider.tsx:94-97` consulta '(prefers-contrast: high)'. O valor padronizado e aceito pelos navegadores é 'more'; com 'high' a consulta nunca casa, então o tema contrast não é escolhido. A escolha manual do usuário já fica gravada e tem prioridade (linhas 113-124).
- **Escopo, fazer:**
  1. Trocar por '(prefers-contrast: more)' em getSystemContrastPreference.
  2. Criar teste com matchMedia simulado: com more e sem escolha gravada, a variante é contrast; com escolha gravada, vale a gravada.
- **Escopo, NÃO fazer:** Não mudar cores do tema nem a tela de aparência.
- **Arquivos/objetos:** `src/contexts/ThemeProvider.tsx`, `src/contexts/__tests__/ThemeProvider.contraste.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rn "prefers-contrast: high" src` → 0 linhas
  - [ ] `npx vitest run src/contexts/__tests__` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Com prefers-contrast: more emulado no Chrome e sem preferência salva, o site abre com a classe theme-contrast
  - [ ] Inventário atualizado: OBS-A3-01 → resolvido (E073)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E074 — Apagar 5 peças de modelo nunca usadas e as 2 dependências que elas seguram

- **Rastreio:** N-247
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E072, E073, E075, E076
- **Objetivo de negócio:** Instalação menor e menos código de modelo para manter.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** src/components/ui tem breadcrumb, carousel, drawer, pagination e sidebar (737 linhas) do modelo inicial, fora do grafo de imports; `hooks/use-mobile.tsx` só serve à sidebar. embla-carousel-react só é importado por `carousel.tsx` e vaul só por `drawer.tsx`. O carrossel vivo é ui/mobile/Carousel. `ui/command.tsx` está vivo na busca global.
- **Escopo, fazer:**
  1. Confirmar com grep que ninguém importa os 5 arquivos nem use-mobile.
  2. Apagar os 6 arquivos.
  3. Remover embla-carousel-react e vaul do `package.json` e atualizar `package-lock.json` e bun.lock juntos.
- **Escopo, NÃO fazer:** Não tocar em command, dialog, sheet nem em `components/sidebar/*`, que é o menu real.
- **Arquivos/objetos:** `src/components/ui/breadcrumb.tsx`, `src/components/ui/carousel.tsx`, `src/components/ui/drawer.tsx`, `src/components/ui/pagination.tsx`, `src/components/ui/sidebar.tsx`, `src/hooks/use-mobile.tsx`, `package.json`, `package-lock.json`, `bun.lock`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rn "['\"]vaul['\"]\|embla-carousel" src package.json` → 0 linhas
  - [ ] `npm ci --ignore-scripts` → sai com código 0
  - [ ] `npm run build` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Menu lateral, busca Ctrl+K e painéis laterais abrem como antes
  - [ ] Inventário atualizado: N-247 → parcial, fecha em E076
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit, incluindo os dois lockfiles.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E075 — Desenhar só as linhas visíveis na lista de Alertas de Evento

- **Rastreio:** OBS-B2a-01
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E072, E073, E074, E077
- **Objetivo de negócio:** A tela de alertas de evento rola sem travar mesmo com 500 alertas.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `EventAlertsDashboardPage.tsx:97` busca até 500 alertas e desenha um botão para cada um em "Alertas recentes" (alerts.map dentro de ScrollArea h-80). A auditoria marcou N-262 como pronta por causa de `ui/EventTimeline.tsx`, que usa @tanstack/react-virtual, mas esse arquivo não é importado por nenhuma tela.
- **Escopo, fazer:**
  1. Extrair a lista para um componente próprio que usa useVirtualizer com a área de rolagem do ScrollArea.
  2. Manter clique, foco pelo teclado e leitura por leitor de tela (posição e total em cada item).
  3. Criar teste: com 500 alertas, menos de 60 botões no DOM e o clique ainda abre a tratativa.
  4. Corrigir a nota da N-262 no documento de estado.
- **Escopo, NÃO fazer:** Não mudar a consulta, os filtros nem o visual da linha. Não religar ui/EventTimeline: ela é apagada em E076.
- **Arquivos/objetos:** `src/pages/EventAlertsDashboardPage.tsx`, `src/components/events/EventAlertsVirtualList.tsx` (novo), `src/components/events/__tests__/EventAlertsVirtualList.test.tsx` (novo), `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/components/events/__tests__/EventAlertsVirtualList.test.tsx` → 0 falhas
  - [ ] `grep -rln "useVirtualizer" src/components/events` → 1 arquivo
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Com mais de 60 alertas no período, document.querySelectorAll na lista devolve menos de 60 botões e a rolagem chega ao último
  - [ ] Inventário atualizado: OBS-B2a-01 → resolvido (E075)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E076 — Apagar componentes duplicados de ui/ e 3 da raiz que nenhuma tela usa

- **Rastreio:** N-247, N-221
- **Onda / ordem:** Onda 4 · depois de E075 · paralelizável com E073, E074, E077, E078
- **Objetivo de negócio:** Menos cópias do mesmo componente e menos correção feita no arquivo errado.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O grafo a partir de `main.tsx` deixa de fora, em ui/: BottomSheet, EventTimeline, LoadingSpinner, NotificationCenter, Notifications e SearchInput; na raiz: StatusBadge, TableSkeleton e Tooltip. mobile/useSwipe e PullToRefresh só passam por um reexport.
- **Escopo, fazer:**
  1. Confirmar com grep, um a um, que não há importador fora da própria lista.
  2. Apagar os arquivos; em `ui/MobileInteractions.tsx` deixar só o Carousel.
  3. Apagar as citações em `src/lib/README.md` e `src/utils/README.md`.
- **Escopo, NÃO fazer:** Não apagar `ui/EmptyState.tsx`, `StatCard.tsx`, `analysis/StatCard.tsx` nem `analyticsConstants.ts`: o PLANO-150 usa ou trata. Nada da categoria D. Pastas duplicadas, NotificationConfig e clips ficam para a etapa E082.
- **Arquivos/objetos:** `src/components/ui/BottomSheet.tsx`, `src/components/ui/bottom-sheet/ActionSheet.tsx`, `src/components/ui/EventTimeline.tsx`, `src/components/ui/LoadingSpinner.tsx`, `src/components/ui/NotificationCenter.tsx`, `src/components/ui/Notifications.tsx`, `src/components/ui/SearchInput.tsx`, `src/components/ui/MobileInteractions.tsx`, `src/components/ui/mobile/useSwipe.ts`, `src/components/ui/mobile/PullToRefresh.tsx`, `src/components/StatusBadge.tsx`, `src/components/TableSkeleton.tsx`, `src/components/Tooltip.tsx`, `src/lib/README.md`, `src/utils/README.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] `npm run build` → sai com código 0
  - [ ] `grep -rn "useSwipe" src` → 0 linhas
  - [ ] `npx vitest run src` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: /cameras no celular ainda atualiza ao puxar para baixo e o carrossel da grade ainda troca de câmera
  - [ ] Inventário atualizado: N-247, N-221 → resolvido (E076)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E077 — Abrir a gravação arquivada a partir do selo de evidência

- **Rastreio:** N-299
- **Onda / ordem:** Onda 4 · depois de E022 · paralelizável com E075, E076, E078, E079
- **Objetivo de negócio:** O usuário consegue ver a prova que está selando, mesmo quando ela já foi arquivada.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** resolve-media-url devolve ready, `restore_in_progress` ou `restore_initiated` a partir de `asset_id`, mas nenhuma tela a chama. `EvidenceSealDialog.tsx:340-385` lista a mídia candidata sem opção de ver. ⚠ `media_assets` tinha 0 linhas em produção.
- **Escopo, fazer:**
  1. Criar useResolveMediaUrl com functions.invoke("resolve-media-url", { body: { `asset_id` } }).
  2. Adicionar o botão "Ver" por arquivo candidato no diálogo.
  3. Tratar os três estados: abrir vídeo, "Recuperando do arquivo, previsão X" e erro.
  4. Testar cada estado com a edge simulada.
- **Escopo, NÃO fazer:** Não disparar recuperação Expedited, que custa mais, e não mudar o cálculo do selo.
- **Arquivos/objetos:** `src/components/evidence/EvidenceSealDialog.tsx`, `src/hooks/useEvidenceSeal.ts`, `src/hooks/useResolveMediaUrl.ts` (novo), `src/hooks/__tests__/useResolveMediaUrl.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/hooks/__tests__/useResolveMediaUrl.test.tsx` → 0 falhas, com ready, `restore_in_progress` e erro
  - [ ] `grep -rn "resolve-media-url" src --include=*.ts --include=*.tsx | grep invoke` → 1 linha
  - [ ] `npm run type-check:strict` → 0 erros
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /evidence-exports, clicar em "Ver" num arquivo recente → vídeo abre (⚠ exige mídia real em `media_assets`)
  - [ ] Inventário atualizado: N-299 → resolvido (E077)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E078 — Remover comandos npm e scripts de shell que não fazem o que dizem

- **Rastreio:** N-354, N-365
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E075, E076, E077, E079
- **Objetivo de negócio:** Nenhum comando do projeto diz "Deployment complete" sem publicar nada.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `package.json` tem analyze, release, lint:css, bundle-size, size-limit e report:mobile-nav-diff sem pacote, configuração ou arquivo. `scripts/deploy.sh` só builda e diz que publicou; outros utilitários sem chamador (`analyze-bundle.sh`, `db-migrate.sh`, `pre-commit.sh`, `wave-59-*.py`) duplicam comandos npm.
- **Escopo, fazer:**
  1. Remover os 6 comandos e as dependências size-limit, @size-limit/file, stylelint e stylelint-config-standard dos dois lockfiles.
  2. Apagar os utilitários de shell e Python sem chamador, exceto `generate-types.sh` e `generate-api-sdk.mjs`, que o `package.json` usa.
  3. Conferir `seed.sh` e `seed-rules.mjs`: se citarem tabela inexistente, apagar também.
  4. Atualizar `scripts/automation.config.json`, `docs/AUTOMACAO_LOCAL.md`, `scripts/README.md` e `knip.json`.
- **Escopo, NÃO fazer:** Não remover build:analyze nem check:bundle-size, que funcionam.
- **Arquivos/objetos:** `package.json`, `package-lock.json`, `bun.lock`, `scripts/deploy.sh`, `scripts/analyze-bundle.sh`, `scripts/db-migrate.sh`, `scripts/pre-commit.sh`, `scripts/health-check.sh`, `scripts/automation.config.json`, `docs/AUTOMACAO_LOCAL.md`, `scripts/README.md`, `knip.json`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `node -e "const s=require('./package.json').scripts;process.exit(['analyze','release','lint:css','bundle-size','size-limit','report:mobile-nav-diff'].some(k=>s[k])?1:0)"` → exit 0
  - [ ] `npm run check:lockfile-parity` → exit 0
  - [ ] `node scripts/automation.mjs doctor --static` → "issues":[]
  - [ ] `npm run build && npm run check:bundle-size` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: `/auth` e `/dashboard` abrem → 0 erro novo no console
  - [ ] Inventário atualizado: N-354 → resolvido (E078)
  - [ ] Inventário atualizado: N-365 → parcial, fecha em E177
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E079 — Tirar do menu de produção a tela Cobertura de Testes, que não tem dado para mostrar

- **Rastreio:** N-401
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E077, E078, E080, E081
- **Objetivo de negócio:** O administrador deixa de abrir uma tela técnica que só exibe erro.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `/coverage` está no menu de admin (`sidebar/config/categories.ts:366-371`) e na rota `src/App.tsx:836`. Ela lê `/coverage-report.json`, que só o CI gera como artefato; o arquivo não está em `public/`. Na Vercel o desvio geral do `vercel.json` devolve o HTML do app com status 200, então a leitura do JSON falha. ⚠ confirmar no site.
- **Escopo, fazer:**
  1. Registrar a rota `/coverage` só com `import.meta.env.DEV`, como já se faz com `/dev/loading-states`.
  2. Remover o item do menu lateral, do `Breadcrumbs` e do `RouteAnnouncer` fora de desenvolvimento.
  3. Ajustar `docs/COVERAGE_DASHBOARD.md`: em produção o relatório é o artefato `coverage-report` do CI.
- **Escopo, NÃO fazer:** Não rodar a suíte dentro do build da Vercel e não commitar o relatório em `public/`.
- **Arquivos/objetos:** `src/App.tsx`, `src/components/sidebar/config/categories.ts`, `src/components/Breadcrumbs.tsx`, `src/components/ui/RouteAnnouncer.tsx`, `docs/COVERAGE_DASHBOARD.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run build && grep -rl "coverage-report.json" dist/assets` → nenhum arquivo
  - [ ] `npx vitest run src/components/navigation` → todos passam
  - [ ] `npm run type-check:strict` → saída sem erro
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Como admin, o menu não mostra "Cobertura" e `/coverage` cai na página não encontrada
  - [ ] Inventário atualizado: N-401 → resolvido (E079)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; nenhum dado muda.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E080 — Desinstalar as 15 dependências que nenhum código importa

- **Rastreio:** N-429, N-389
- **Onda / ordem:** Onda 4 · depois de E005 · paralelizável com E077, E079, E081, E082
- **Objetivo de negócio:** Instalação mais rápida e menos alertas de segurança de pacotes que o sistema não usa.
- **Tipo:** limpeza · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A PR #723 tirou 11 pacotes. Sobraram sem importação em `src`, `scripts` e configs: `msw`, `vite-plugin-pwa`, `workbox-{window,precaching,routing}`, `react-error-boundary`, `react-resizable-panels`, `react-virtuoso`, `@tanstack/react-query-devtools`, `jest-axe`, `source-map-explorer`, `@radix-ui/react-aspect-ratio` e os tipos de `dompurify`, `file-saver`, `sanitize-html`.
- **Escopo, fazer:**
  1. Conferir cada um com `npm ls <pacote>` para ver se é exigido por outro; se for só direto, remover.
  2. Regenerar `package-lock.json` e `bun.lock` juntos.
  3. Tirar os nomes de `knip.json` (`ignoreDependencies`), `scripts/install-all-deps.sh` e `scripts/install-deps.sh`, e `VITE_ENABLE_MSW` de `.env.test`.
- **Escopo, NÃO fazer:** Não remover `react-is`, `uri-js`, `dom-accessibility-api`, `fast-glob` e `@rolldown/pluginutils`; `embla` e `vaul` saem com N-247.
- **Arquivos/objetos:** `package.json`, `package-lock.json`, `bun.lock`, `knip.json`, `scripts/install-all-deps.sh`, `scripts/install-deps.sh`, `.env.test`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `node scripts/check-lockfile-parity.mjs` → código 0
  - [ ] `npm ci --ignore-scripts && npm run build` → conclui com código 0
  - [ ] `npx vitest run` → mesmo número de testes de antes, 0 falhas
  - [ ] `grep -cE "msw|workbox|virtuoso|jest-axe" package.json` → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Após o deploy, `/dashboard`, `/cameras` e `/analytics` abrem sem erro no console
  - [ ] Inventário atualizado: N-429 → resolvido (E080)
  - [ ] Inventário atualizado: N-389 → parcial, fecha em E183
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e os dois lockfiles juntos.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
