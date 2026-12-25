# Preparação

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E001 --> E002
  E002 --> E003
  E002 --> E004
  E002 --> E005
```

### E001 — Reconferir a main antes de começar e marcar o que já mudou

- **Rastreio:** OBS-ESTADO-02, DIV-10
- **Onda / ordem:** Preparação · depois de nenhuma · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Ninguém refaz trabalho que outra pessoa entregou depois deste plano.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A auditoria é de 28/11 (HEAD 36b1dba) e este plano foi conferido na main 0c13374, de 25/12. Entre os dois houve 397 commits, e outras sessões trabalham no mesmo repositório. A PR 713 estava aberta em `semantic-release.yml` e `release.yml`.
- **Escopo, fazer:**
  1. Rodar `git log --stat 0c13374..origin/main` e listar os arquivos tocados.
  2. Cruzar a lista com "Arquivos/objetos" de cada etapa e anotar 🔄 nas afetadas, em `plano_200_etapas.csv`.
  3. Listar as PRs abertas e anotar quais etapas elas bloqueiam.
- **Escopo, NÃO fazer:** Não reauditar o sistema inteiro nem alterar o conteúdo das etapas.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] `git log --oneline 0c13374..origin/main | wc -l` → número registrado no topo do CSV ou da PR
  - [ ] Toda etapa que cita arquivo mudado tem 🔄 na coluna status → diferença 0 entre as duas listas
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: DIV-10 → resolvido (E001)
  - [ ] Inventário atualizado: OBS-ESTADO-02 → parcial, fecha em E194
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E002 — Confirmar os acessos e as ferramentas que as etapas exigem

- **Rastreio:** DIV-20, OBS-11-02, N-297
- **Onda / ordem:** Preparação · depois de E001 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Descobrir agora, e não no meio do trabalho, qual acesso falta.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Na sessão que escreveu este plano não havia conector do banco do Visão (projeto pmzxbffnbenkmzpnbehb), e o endereço público do site não abria. GitHub e Vercel (projeto visao-v2, time promo-brindes-2027) responderam. A publicação de edges é manual hoje.
- **Escopo, fazer:**
  1. Testar leitura no banco com `select 1` e listar as edges publicadas pelo conector ou pelo CLI do Supabase.
  2. Testar escrita no GitHub criando e apagando uma branch própria.
  3. Ler a última publicação da Vercel e a lista de nomes de segredos das edges e do GitHub (só nomes).
  4. Conferir versões locais: Node 22, npm, Deno, psql e Docker.
- **Escopo, NÃO fazer:** Não criar, trocar nem imprimir valor de segredo.
- **Arquivos/objetos:** `docs/estado/11-CREDENCIAIS-PRODUCAO.md`
- **Checklist de conclusão:**
  - [ ] Tabela com banco, edges, GitHub, Vercel, Node, Deno, psql e Docker → 8 linhas com "ok" ou "falta"
  - [ ] Cada "falta" traz a lista de etapas que ficam bloqueadas
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: DIV-20, OBS-11-02 → resolvido (E002)
  - [ ] Inventário atualizado: N-297 → parcial, fecha em E103
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E003 — Conferir no banco quais das 10 migrations de 13 a 24/12 estão aplicadas

- **Rastreio:** DIV-21, OBS-16-01, OBS-ESTADO-03
- **Onda / ordem:** Preparação · depois de E002 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Saber o que de fato vale em produção antes de mexer: a tela de metas e duas rotinas dependem de migrations sem prova de aplicação.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A main tem 10 migrations entre 20261213050000 e 20261224120000; 16-REPO-VS-PRODUCAO mediu 467 arquivos contra 52 linhas em `schema_migrations` em 18/12. Lá, `kpi_goals` não existia. As de 20261213140000 e 20261214014000 têm efeito registrado em `BANCO-ESTADO-REAL.md` §2.1. As outras: ⚠ confirmar. Merge não aplica migration neste repo.
- **Escopo, fazer:**
  1. Só leitura no projeto pmzxbffnbenkmzpnbehb: rode `to_regclass` para `public.kpi_goals` e `public.web_vitals_events`.
  2. Rode `edge_function_cron_extra_headers('camera-health-monitor')` ? 'x-cron-secret' (só verdadeiro/falso; nunca imprima o valor).
  3. Conte `plate_detections` com plate='HID0H00' e `behavior_analyses` sem câmera entre 05 e 09/08/2026 (esperado 0 se a limpeza rodou).
  4. Para as que só trocam função, compare `pg_get_functiondef` com o arquivo. Anote aplicada ou ausente para cada uma das 10.
  5. Se `kpi_goals` falta, siga E123; se o cabeçalho falta, siga E064; se a limpeza falta, peça aprovação do dono; as demais ausentes vão para a N-280.
- **Escopo, NÃO fazer:** Não aplicar nada nesta etapa, não usar db push e não copiar valor de segredo para PR ou documento.
- **Arquivos/objetos:** `docs/estado/BANCO-ESTADO-REAL.md`, `supabase/migrations/20261218100000_kpi_goals_metas_de_produtividade.sql`, `supabase/migrations/20261224120000_cron_secret_camera_health_e_rtsp.sql`, `supabase/migrations/20261213141500_remove_registros_simulados.sql`
- **Checklist de conclusão:**
  - [ ] Tabela em `BANCO-ESTADO-REAL.md` com 10 linhas, cada uma com a query usada e aplicada/ausente
  - [ ] grep -c "202612[12][0-9]" na seção nova → 10 ou mais
  - [ ] `git diff --stat` → só `docs/estado/BANCO-ESTADO-REAL.md`
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: OBS-ESTADO-03 → resolvido (E003)
  - [ ] Inventário atualizado: DIV-21 → parcial, fecha em E064; OBS-16-01 → parcial, fecha em E123
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit do documento; nada foi alterado no banco.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E004 — Medir se as rotinas do banco chegam às edges e quais erros existem hoje

- **Rastreio:** N-282, N-300
- **Onda / ordem:** Preparação · depois de E002 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O dono sabe se os vigias e avisos automáticos estão mesmo rodando.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `AGENTS.md` diz que 0 de 70 jobs citam o endereço morto; `docs/agentes/banco.md` ainda diz que 14 falham. A migration 20261224120000 (segredo para camera-health-monitor e rtsp-revalidate-scheduler) não tem prova de aplicação. Os 90.462 erros antigos eram um só, já corrigido (08-RUNTIME, R2).
- **Escopo, fazer:**
  1. Contar `net._http_response` por `status_code` nas últimas 24 h e cruzar os não 200 com cron.job.
  2. Ler `pg_get_functiondef` de `edge_function_cron_extra_headers` e conferir se lista camera-health-monitor.
  3. Agrupar `edge_function_error_audit` por `function_name` e `error_code` nos últimos 7 dias.
  4. Corrigir `docs/agentes/banco.md` seções 1 e 2; se houver 401 → E064 vira prioridade; se só 200 → fechar.
- **Escopo, NÃO fazer:** Só SELECT; não recriar job nem aplicar migration nesta etapa.
- **Arquivos/objetos:** `docs/agentes/banco.md`, `docs/estado/BANCO-ESTADO-REAL.md`
- **Checklist de conclusão:**
  - [ ] `select status_code, count(*) from net._http_response group by 1` → tabela anexada na PR
  - [ ] `select count(*) from edge_function_error_audit where created_at > now() - interval '7 days'` → número registrado
  - [ ] `grep -n "Débito restante" docs/agentes/banco.md` → 0 linhas
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-282, N-300 → resolvido (E004)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit de documentação.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E005 — Provar se a análise de imagem por IA responde em produção

- **Rastreio:** N-118
- **Onda / ordem:** Preparação · depois de E002 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Saber hoje se rosto, placa, EPI e comportamento funcionam ou estão parados por falta de chave.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** As 7 funções de visão usam `_shared/visionProvider.ts`, que sem chave responde `vision_provider_not_configured`. docs/estado/11 mediu em 02/12 que nenhuma chave de IA existia em produção; não há medição posterior no repositório. Esta sessão não teve acesso ao painel nem ao banco.
- **Escopo, fazer:**
  1. Rodar supabase secrets list `--project-ref` pmzxbffnbenkmzpnbehb e filtrar SILICONFLOW, LOVABLE e REPLICATE, só nomes.
  2. Com um usuário de teste, chamar detect-faces e analyze-license-plate com imagens de teste sem pessoa real.
  3. Se 200: anotar provedor, tempo e custo da chamada no doc 11 e fechar.
  4. Se faltar chave: registrar o segredo ausente e levar ao dono a decisão D19.
- **Escopo, NÃO fazer:** Não criar conta, chave nem gravar segredo. Não usar foto de colaborador nem imagem de câmera real.
- **Arquivos/objetos:** `docs/estado/11-CREDENCIAIS-PRODUCAO.md`, `supabase/functions/_shared/visionProvider.ts`
- **Checklist de conclusão:**
  - [ ] `supabase secrets list` → lista de nomes anexada, sem valores
  - [ ] POST detect-faces com imagem de teste → status e corpo anexados (200, ou erro `vision_provider_not_configured`)
  - [ ] `grep -n "2026-12\|2027-01" docs/estado/11-CREDENCIAIS-PRODUCAO.md` → linha com a data desta medição
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Em produção: o doc 11 diz, com data, se as 7 funções de visão respondem 200 ou qual segredo falta
  - [ ] Inventário atualizado: N-118 → parcial, fecha em E178
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a nota no documento.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
