# Fechamento

Leia antes as regras globais em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md). Etapa sem dependência própria na lista só espera a onda anterior.

```mermaid
flowchart LR
  E084 --> E191
  E092 --> E192
  E046 --> E193
  E049 --> E193
  E003 --> E194
  E190 --> E195
  E194 --> E195
  E195 --> E196
  E196 --> E197
  E196 --> E198
  E198 --> E199
  E197 --> E200
  E199 --> E200
```

### E191 — Marcar como histórico os relatórios que afirmam entregas inexistentes

- **Rastreio:** N-240, OBS-D-01
- **Onda / ordem:** Fechamento · depois de E084 · paralelizável com E192, E194
- **Objetivo de negócio:** Ninguém mais planeja contando com componentes que só existem no papel.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `CHANGELOG.md:762` (3.0.0) anuncia mais de 130 componentes, 35 hooks e 45 utilitários; `docs/V19_IMPLEMENTATION_COMPLETE.md`, `V20_COMPLETE.md`, `V20_IMPLEMENTATION.md`, `V21_COMPLETE.md` e `V24_COMPLETE.md` repetem. Busca por SearchBar, MaskedInput e Countdown em src dá zero. `CODE_MARKERS_TRACKING.md` lista 25 marcadores já resolvidos. Existe docs/archive.
- **Escopo, fazer:**
  1. Pôr no topo da seção 3.0.0 do CHANGELOG um aviso datado: lista não confere com o código, ver docs/estado/10.
  2. Mover os relatórios V19 a V24 para docs/archive com o mesmo aviso no topo.
  3. Apagar `docs/CODE_MARKERS_TRACKING.md`.
  4. Corrigir os links que apontavam para os arquivos movidos.
- **Escopo, NÃO fazer:** Não reescrever a história do CHANGELOG nem mover documentos de docs/estado.
- **Arquivos/objetos:** `CHANGELOG.md`, `docs/V19_IMPLEMENTATION_COMPLETE.md`, `docs/V19_PROGRESS.md`, `docs/V20_COMPLETE.md`, `docs/V20_IMPLEMENTATION.md`, `docs/V21_COMPLETE.md`, `docs/V24_COMPLETE.md`, `docs/CODE_MARKERS_TRACKING.md`
- **Checklist de conclusão:**
  - [ ] `ls docs/V2*_COMPLETE.md docs/CODE_MARKERS_TRACKING.md` → nenhum arquivo
  - [ ] `grep -c "docs/estado/10" CHANGELOG.md` → 1 ou mais
  - [ ] `npm run format:check` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-240, OBS-D-01 → resolvido (E191)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E192 — Alinhar os guias de desempenho ao que o código faz e ao que foi medido

- **Rastreio:** N-271, N-272, N-263
- **Onda / ordem:** Fechamento · depois de E092 · paralelizável com E191, E193, E194
- **Objetivo de negócio:** As metas de velocidade deixam de aparecer como cumpridas sem medição.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `PERFORMANCE_GUIDE.md:14-17` e 28-41 marca LCP, FID, CLS e TTI com visto verde, cita cache LRU, service worker de cache e 350 KB no total. `PERFORMANCE.md:113` mostra cacheTime de 30 min e `FUNCIONALIDADES_COMPLETAS.md:370` diz retry 1; o real é staleTime 5 min e retry 3 (`App.tsx:142-144`). O FID foi trocado pelo INP (`perfMetrics.ts`).
- **Escopo, fazer:**
  1. Juntar os 3 guias num só `PERFORMANCE.md` e apagar os outros dois.
  2. Preencher a coluna "medido" com o Lighthouse da main e com `web_vitals_events`, com data; sem dado, escrever "não medido".
  3. Copiar os limites reais de `check-bundle-size.mjs` e `lighthouse-budgets.json`.
  4. Corrigir a linha do React Query nos dois documentos.
- **Escopo, NÃO fazer:** Não mudar retry nem cache no código: 3 tentativas com espera crescente é o comportamento desejado hoje.
- **Arquivos/objetos:** `docs/PERFORMANCE.md`, `docs/PERFORMANCE_GUIDE.md`, `docs/PERFORMANCE_OPTIMIZATION.md`, `FUNCIONALIDADES_COMPLETAS.md`
- **Checklist de conclusão:**
  - [ ] `ls docs/PERFORMANCE_GUIDE.md docs/PERFORMANCE_OPTIMIZATION.md` → arquivo inexistente nos dois
  - [ ] `grep -n "FID\|cacheTime\|LRU" docs/PERFORMANCE.md` → 0 linhas
  - [ ] `grep -n "retry 1" FUNCIONALIDADES_COMPLETAS.md` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-271, N-272, N-263 → resolvido (E192)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E193 — Encerrar o plano de migração da Lovable com o estado verdadeiro

- **Rastreio:** N-279
- **Onda / ordem:** Fechamento · depois de E046, E049 · paralelizável com E192, E194
- **Objetivo de negócio:** Acaba a dúvida sobre o que ainda prende o sistema à conta antiga.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D31 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `MIGRATION_PLAN.md` mostra as fases 3 e 4 como não iniciadas e, no fim, todos os critérios marcados como feitos. O CHANGELOG não registra a migração. O que ainda liga à Lovable é o login Google e o fallback de IA em `_shared/visionProvider.ts:54`.
- **Escopo, fazer:**
  1. Trocar o topo por "Encerrado em DATA" com uma tabela curta: feito, substituído, pendente com link da etapa.
  2. Desmarcar o que não tem evidência.
  3. Registrar a migração de 31/07 no CHANGELOG.
  4. Listar o que precisa estar pronto antes de apagar o projeto antigo, conforme a decisão D31.
- **Escopo, NÃO fazer:** Não apagar nada na Lovable, não criar tag retroativa v2.2.1 e não reescrever o histórico do plano.
- **Arquivos/objetos:** `docs/MIGRATION_PLAN.md`, `CHANGELOG.md`
- **Checklist de conclusão:**
  - [ ] Resposta de D31 registrada em `decisoes.md`
  - [ ] `grep -c "Não iniciada" docs/MIGRATION_PLAN.md` → 0
  - [ ] `grep -n "2026-07-31" CHANGELOG.md` → 1 linha sobre a migração
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-279 → resolvido (E193)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E194 — Marcar no `ESTADO_ATUAL` e na auditoria o que já foi resolvido

- **Rastreio:** OBS-ESTADO-02
- **Onda / ordem:** Fechamento · depois de E003 · paralelizável com E191, E192, E193
- **Objetivo de negócio:** O dono e os agentes leem um veredito que separa o que falta do que já foi feito.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `ESTADO_ATUAL.md` é de 16/08 e o `AGENTS.md` manda lê-lo como veredito. O risco 1 (:128) e os passos 1, 3, 6, 7, 9, 10 e 11 (:286-301) já foram resolvidos, mas seguem na lista. Em `10-PLANEJADO-VS-IMPLEMENTADO.md`, a seção 3 (7 achados) e a seção 6 (D-01 a D-21) não têm estado, embora `12-SESSAO-2026-12-02.md` §4 corrija vários.
- **Escopo, fazer:**
  1. `ESTADO_ATUAL.md`: acrescente a coluna Estado nas duas tabelas de próximos passos, com prova (PR ou arquivo:linha).
  2. Marque o risco 1 como corrigido e, no risco 3, cite a PR #662 e o que ainda falta (N-280).
  3. No documento 10, acrescente uma linha de estado em cada achado da seção 3 e a coluna Hoje na tabela da seção 6.
- **Escopo, NÃO fazer:** Não apagar o texto original, não recalcular percentuais e não mudar as linhas N da seção 4.
- **Arquivos/objetos:** `ESTADO_ATUAL.md`, `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`
- **Checklist de conclusão:**
  - [ ] Cada um dos 11 passos do `ESTADO_ATUAL.md` tem estado preenchido
  - [ ] Cada linha D-01 a D-21 da seção 6 tem estado → 21 preenchidas
  - [ ] `npm run format:check` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: OBS-ESTADO-02 → resolvido (E194)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter o commit.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E195 — Reconciliar o inventário da auditoria, de N-001 a N-225

- **Rastreio:** N-001 a N-225, só os 112 em aberto (matriz)
- **Onda / ordem:** Fechamento · depois de E190, E194 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Cada item prometido termina com um destino escrito.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md` guarda um veredito por linha. São 112 linhas em aberto nesta metade. A `matriz_rastreabilidade.md` diz qual etapa responde por cada uma.
- **Escopo, fazer:**
  1. Para cada ID, ler o status das etapas ligadas a ele na matriz.
  2. Atualizar o veredito da linha: resolvido (Exxx e PR), bloqueado (Dnn ou motivo) ou descartado (motivo).
  3. Atualizar a mesma linha na matriz.
- **Escopo, NÃO fazer:** Não apagar linha nem texto original da auditoria.
- **Arquivos/objetos:** `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`, `docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md`
- **Checklist de conclusão:**
  - [ ] IDs desta metade sem destino escrito em `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md` → 0
  - [ ] Toda linha "resolvido" traz número de PR → 0 sem PR
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: IDs do rastreio com destino escrito
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E196 — Reconciliar o inventário de N-226 em diante, as divergências e as observações

- **Rastreio:** N-226 a N-439 em aberto, DIV-01 a DIV-21 e todos os OBS (matriz)
- **Onda / ordem:** Fechamento · depois de E195 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** Nenhuma pendência fica sem dono no fim do plano.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Segunda metade: 154 linhas da tabela e 77 itens derivados (DIV e OBS), criados neste plano a partir das seções 3 e 6 e dos documentos 11 a 16.
- **Escopo, fazer:**
  1. Repetir o procedimento da etapa anterior para estas linhas.
  2. Para DIV e OBS, escrever o destino na matriz e, quando houver, na seção de origem do documento 10.
  3. Recontar os vereditos e corrigir os totais da seção 2.
- **Escopo, NÃO fazer:** Não mudar a nota de itens que nenhuma etapa tocou.
- **Arquivos/objetos:** `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`, `docs/plano-execucao-2026-12-25/matriz_rastreabilidade.md`
- **Checklist de conclusão:**
  - [ ] IDs desta metade sem destino escrito → 0
  - [ ] Totais da seção 2 iguais à contagem por veredito da seção 4 → diferença 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: IDs do rastreio com destino escrito
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E197 — Registrar as decisões respondidas, as adiadas e o caminho seguro aplicado

- **Rastreio:** N-005, N-028, N-030, N-090, N-116, N-117, N-138, N-183, N-192, N-210, N-211, N-269, N-336, N-394, N-397, N-400, N-413, OBS-14-01, OBS-A1-01
- **Onda / ordem:** Fechamento · depois de E196 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O dono vê numa lista o que decidiu, o que adiou e o que isso deixou parado.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O plano abre 46 decisões. Sem resposta, vale o caminho seguro escrito em cada uma. Estes IDs dependem só de decisão e não têm etapa de execução.
- **Escopo, fazer:**
  1. Em `decisoes.md`, preencher em cada decisão a resposta, a data e quem respondeu, ou "adiada".
  2. Para as adiadas, confirmar que o caminho seguro foi aplicado e citar a etapa.
  3. Para as aprovadas sem etapa, abrir uma issue com o pedido do dono.
- **Escopo, NÃO fazer:** Não responder decisão no lugar do dono.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/decisoes.md`
- **Checklist de conclusão:**
  - [ ] Decisões com "Resposta:" preenchida → 46 de 46
  - [ ] Decisões adiadas sem caminho seguro citado → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: IDs do rastreio com destino escrito
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E198 — Refazer a auditoria só dos itens tocados, lendo o código

- **Rastreio:** N-414, N-358
- **Onda / ordem:** Fechamento · depois de E196 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O que foi marcado como resolvido está mesmo no código.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** O dono pede prova por arquivo e linha, não por título de PR. Vale só para os itens que as etapas marcaram como resolvidos.
- **Escopo, fazer:**
  1. Listar os IDs com "resolvido (Exxx)" no inventário.
  2. Por um agente que não executou a etapa, repetir os comandos técnicos do checklist na main atual.
  3. Rodar type-check:strict, lint, testes e build na main e guardar as saídas.
  4. Item que falhar volta para 🟨, com a evidência.
- **Escopo, NÃO fazer:** Não corrigir código nesta etapa.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/MINI_AUDITORIA.md` (novo)
- **Checklist de conclusão:**
  - [ ] Tabela ID, comando, saída, veredito → uma linha para cada ID resolvido
  - [ ] `npm run type-check:strict && npm run lint && npm run test -- --run && npm run build` na main → exit 0
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: IDs do rastreio com destino escrito
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR do relatório.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E199 — Refazer a conferência dos itens tocados em produção, só com leitura

- **Rastreio:** N-302, N-300, N-277
- **Onda / ordem:** Fechamento · depois de E198 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O que está resolvido no código também vale no site, no banco e nas edges.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Merge não aplica migration nem publica edge neste repositório, então código certo não prova produção certa.
- **Escopo, fazer:**
  1. Comparar o sha da publicação da Vercel com a main.
  2. Comparar as edges publicadas com o repositório, com o verificador criado na etapa E098.
  3. No banco, só com SELECT, conferir tabelas, políticas e rotinas criadas pelas etapas de banco.
  4. Contar as respostas das rotinas nas últimas 24 h.
- **Escopo, NÃO fazer:** Só leitura: não aplicar, não publicar e não acionar rotina.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/MINI_AUDITORIA.md` (novo)
- **Checklist de conclusão:**
  - [ ] sha da produção igual ao da main, ou diferença só em docs → registrado
  - [ ] Edges fora de versão → 0
  - [ ] `select count(*) from net._http_response where status_code in (401,404) and created > now() - interval '24 hours'` → 0
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: IDs do rastreio com destino escrito
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer: só leitura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E200 — Entregar o relatório final de cobertura ao dono

- **Rastreio:** DIV-10, OBS-ESTADO-02
- **Onda / ordem:** Fechamento · depois de E197, E199 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O dono recebe em uma página o que ficou pronto, o que depende dele e o que foi descartado.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha o plano. Usa o CSV, a matriz, as decisões e as duas conferências finais.
- **Escopo, fazer:**
  1. Escrever `RELATORIO_FINAL.md` com até 1 página: resolvidos, bloqueados por decisão, descartados e o ganho de cada onda.
  2. Listar os achados fora de escopo anotados pelos executores, sem descrever falha de segurança aberta.
  3. Atualizar o veredito e a data de `ESTADO_ATUAL.md`.
- **Escopo, NÃO fazer:** Não prometer data nem declarar pronto o que está ⛔.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/RELATORIO_FINAL.md` (novo), `ESTADO_ATUAL.md`
- **Checklist de conclusão:**
  - [ ] resolvidos + bloqueados + descartados = 343 → soma confere
  - [ ] Etapas do CSV sem status final → 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: IDs do rastreio com destino escrito
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
