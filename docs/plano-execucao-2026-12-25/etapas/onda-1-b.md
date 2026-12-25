# Onda 1: Promessas e dados falsos na tela, e guias dos agentes (parte 2 de 2)

### E017 — Exibir a miniatura da câmera com endereço assinado

- **Rastreio:** N-286
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E015, E016, E018, E019
- **Objetivo de negócio:** A foto da câmera aparece no cartão em vez de imagem quebrada.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `useFirstSnapshot.ts:147` e `snapshotPersist.ts:77` usam getPublicUrl no bucket camera-snapshots, que é privado (BANCO-ESTADO-REAL, seção 1). O endereço gravado em cameras.thumbnail não abre. O avatar tinha o mesmo defeito e foi resolvido em `src/lib/avatarUrl.ts`.
- **Escopo, fazer:**
  1. Criar `src/lib/cameraThumbnailUrl.ts` no molde de `avatarUrl.ts`: extrai o caminho e devolve createSignedUrl.
  2. Gravar em cameras.thumbnail o caminho do objeto, não a URL.
  3. Assinar em lote ao carregar em `useCameras.ts`, mantendo URLs externas como estão.
  4. Cobrir com teste: caminho, URL antiga do bucket e URL externa.
- **Escopo, NÃO fazer:** Não tornar o bucket público e não mexer na edge upload-media.
- **Arquivos/objetos:** `src/hooks/useFirstSnapshot.ts`, `src/lib/snapshotPersist.ts`, `src/hooks/useCameras.ts`, `src/lib/avatarUrl.ts`, `src/lib/cameraThumbnailUrl.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -n "getPublicUrl" src/hooks/useFirstSnapshot.ts src/lib/snapshotPersist.ts` → 0 linhas
  - [ ] `npx vitest run src/lib/__tests__/cameraThumbnailUrl.test.ts` → 0 falhas
  - [ ] `npm run type-check:strict` → 0 erros
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Após capturar a primeira foto de uma câmera, a imagem do cartão responde HTTP 200 (⚠ depende de haver câmera cadastrada)
  - [ ] Inventário atualizado: N-286 → resolvido (E017)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; miniaturas já gravadas como caminho voltam a exigir nova captura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E018 — Corrigir as instruções de instalação do agente local na tela

- **Rastreio:** N-406
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E016, E017, E019, E020
- **Objetivo de negócio:** Quem seguir a tela consegue instalar o agente; hoje os dois caminhos mostrados falham.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** A aba de instalação em `src/pages/LocalAgentsPage.tsx:390-397` manda rodar ghcr.io/visao/agent:latest, imagem que nenhum workflow publica. O segundo bloco (:399-404) roda node `dist/index.js` sem compilar antes, e dist não é versionado. O README do agente tem o passo npm run build certo.
- **Escopo, fazer:**
  1. Trocar o bloco Docker por build local: docker build -t visao-agent ./agent e docker run com `--network` host e as mesmas variáveis.
  2. No bloco Node, incluir npm run build entre npm ci e node `dist/index.js`.
  3. Aplicar a mesma troca de imagem em `agent/README.md:30`.
  4. Criar teste que renderiza a aba e confere que ghcr.io/visao não aparece e que npm run build aparece.
- **Escopo, NÃO fazer:** Não inventar endereço de imagem nova: ela só entra na tela depois da etapa E147.
- **Arquivos/objetos:** `src/pages/LocalAgentsPage.tsx`, `agent/README.md`, `src/test/pages/localAgentsInstrucoes.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rn "ghcr.io/visao" src agent` → 0 linhas
  - [ ] `npx vitest run src/test/pages/localAgentsInstrucoes.test.tsx` → todos passam
  - [ ] cd agent && npm ci && npm run build && test -f `dist/index.js` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Aba de instalação da tela de agentes locais mostra docker build e npm run build, sem ghcr.io/visao
  - [ ] Inventário atualizado: N-406 → parcial, fecha em E148
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; não há dado envolvido.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E019 — Fazer o build gravar a versão real em `version.json`

- **Rastreio:** OBS-E-03
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E017, E018, E020, E021
- **Objetivo de negócio:** Evita que cada aba nova recarregue sozinha e volta a avisar quando sai versão nova.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `scripts/generate-version-json.mjs:10` importa só readFileSync e writeFileSync, mas usa readdirSync na linha 17; o erro é engolido e o arquivo sai com buildId "unknown" (executei hoje). `src/lib/buildVersion.ts:73-83` compara com o id do pacote, vê diferença, limpa caches, remove o service worker e recarrega 1 vez por aba. ⚠ confirmar em produção.
- **Escopo, fazer:**
  1. Emitir `version.json` pelo `vite.config.ts` com o mesmo `BUILD_ID` do define (plugin com generateBundle).
  2. Fazer `generate-version-json.mjs` só conferir o arquivo e sair com erro se buildId faltar ou for "unknown".
  3. Em `buildVersion.ts`, ignorar resposta com buildId ausente ou "unknown".
  4. Cobrir em teste: "unknown" não recarrega; id diferente recarrega uma vez.
- **Escopo, NÃO fazer:** Não mudar o intervalo de checagem nem a trava de recarga única da aba.
- **Arquivos/objetos:** `vite.config.ts`, `scripts/generate-version-json.mjs`, `src/lib/buildVersion.ts`, `src/test/lib/buildVersion.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npm run build && node -p "require('./dist/version.json').buildId"` → 12 caracteres hexadecimais, não "unknown"
  - [ ] `grep -l "$(node -p "require('./dist/version.json').buildId")" dist/assets/*.js` → pelo menos 1 arquivo
  - [ ] `npx vitest run src/test/lib/buildVersion.test.ts` → todos passam
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: GET `/version.json` no site devolve buildId hexadecimal; abrir aba nova e esperar 15 s não acrescenta ?`_bv`= na URL
  - [ ] Inventário atualizado: OBS-E-03 → resolvido (E019)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e publicar de novo.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E020 — Parar de mostrar endereço de vídeo inventado sem servidor configurado

- **Rastreio:** N-034, N-042
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E018, E019, E021, E022
- **Objetivo de negócio:** O instalador deixa de configurar câmera com um endereço que não existe.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Sem `VITE_MEDIA_INGEST_HOST`, `CameraIngestPushCard.tsx:44` mostra rtmp://ingest.visao.local. Sem `MEDIAMTX_HLS_BASE`, `rtsp-preview/index.ts:52` devolve https://mediamtx.example.com. O botão "Ativar SRT" aparece, mas `docker/mediamtx.yml` traz srt: no.
- **Escopo, fazer:**
  1. No cartão RTMP, sem host configurado: esconder URL, chave e botões e mostrar "Servidor de vídeo ainda não configurado".
  2. Retirar o botão "Ativar SRT" enquanto o servidor não aceitar SRT.
  3. Em rtsp-preview action start, sem `MEDIAMTX_HLS_BASE`: responder 503 `media_server_not_configured` antes de criar a sessão.
  4. Em `LivePreviewPlayer.tsx`, traduzir esse código para uma frase clara e parar as tentativas automáticas.
- **Escopo, NÃO fazer:** Não criar valor padrão novo de host nem mexer no servidor de vídeo.
- **Arquivos/objetos:** `src/components/cameras/CameraIngestPushCard.tsx`, `src/components/cameras/LivePreviewPlayer.tsx`, `src/components/cameras/__tests__/LivePreviewPlayer.test.tsx`, `supabase/functions/rtsp-preview/index.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `grep -rn "ingest.visao.local\|mediamtx.example.com" src supabase/functions` → 0 linhas
  - [ ] `npx vitest run src/components/cameras` → passa com caso novo de `media_server_not_configured`
  - [ ] POST rtsp-preview {action:start} com JWT e sem a variável → 503 `media_server_not_configured`
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: no assistente de câmera, a aba "Enviar da câmera" mostra o aviso de servidor não configurado
  - [ ] Inventário atualizado: N-034 → parcial, fecha em E141; N-042 → parcial, fecha em E143
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy da versão anterior de rtsp-preview.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E021 — Impedir que o relatório diário diga "0 alertas" quando a contagem falhou

- **Rastreio:** N-105
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E018, E019, E020, E023
- **Objetivo de negócio:** Quem recebe o e-mail diário não confunde falha de leitura com dia tranquilo.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `send-report-email/index.ts:51-53`, 66-68 e 83-85 devolvem zero quando a consulta dá erro, e o e-mail sai com 0 alertas ou 0 câmeras. A contagem traz as linhas com limit(50000); a API do Supabase costuma cortar em 1.000 linhas por resposta ⚠ confirmar o limite do projeto. A rotina send-report-email-daily roda às 11h UTC.
- **Escopo, fazer:**
  1. Trocar a leitura de linhas por contagem exata no banco (count exact, head true), uma por severidade e por situação.
  2. Fazer cada contagem devolver "indisponível" em caso de erro, e o modelo de e-mail escrever "não foi possível ler" no lugar do número.
  3. Cobrir com teste em `_shared/__tests__`: erro nunca vira zero; total acima de 1.000 aparece inteiro.
  4. Publicar com supabase functions deploy send-report-email `--project-ref` pmzxbffnbenkmzpnbehb e chamar com `dry_run`.
- **Escopo, NÃO fazer:** Não mudar horário, destinatário nem criar relatório mensal aqui. Não enviar e-mail real no teste: usar `dry_run`.
- **Arquivos/objetos:** `supabase/functions/send-report-email/index.ts`, `supabase/functions/_shared/reportAggregation.ts`, `supabase/functions/_shared/emailTemplates.ts`, `supabase/functions/_shared/__tests__/reportAggregation_test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `deno test --allow-all supabase/functions/_shared/__tests__/reportAggregation_test.ts` → 0 falhas
  - [ ] `grep -n "limit(50000)" supabase/functions/send-report-email/index.ts` → 0 linhas
  - [ ] POST com x-cron-secret e {"`dry_run`":true} → 200 com total igual ao select count(*) da mesma janela, ou 503 citando o segredo que falta
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: a resposta do `dry_run` em produção traz o total de alertas igual ao count(*) de alerts nas últimas 24 h
  - [ ] Inventário atualizado: N-105 → parcial, fecha em E062
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit e publicar a função de novo.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E022 — Corrigir a chamada do limitador em três edges de mídia

- **Rastreio:** OBS-A2-01, N-149, N-299
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E019, E020, E023, E024
- **Objetivo de negócio:** Mídia arquivada e a rotina de armazenamento voltam a responder em vez de falhar sempre.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `_shared/rateLimiter.ts:29-36` só define ai, standard e sensitive. `archive-warm-to-cold/index.ts:67` e `promote-hot-to-warm/index.ts:60` usam `RATE_LIMITS.strict`; `resolve-media-url/index.ts:139` passa user.id no lugar da requisição e `RATE_LIMITS.default`. As três lançam exceção fora do try. ⚠ confirmar a versão publicada.
- **Escopo, fazer:**
  1. Trocar strict por `RATE_LIMITS.sensitive` nas edges archive-warm-to-cold e promote-hot-to-warm.
  2. Em resolve-media-url, chamar checkRateLimit(req, `RATE_LIMITS.standard`, "resolve-media-url", cors) e devolver rl.response.
  3. Criar teste Deno que percorre os `index.ts` e falha se algum usar nível fora de Object.keys(`RATE_LIMITS`).
  4. Publicar as três edges.
- **Escopo, NÃO fazer:** Não mudar os limites nem criar nível novo; o contador no banco é outra etapa.
- **Arquivos/objetos:** `supabase/functions/resolve-media-url/index.ts`, `supabase/functions/archive-warm-to-cold/index.ts`, `supabase/functions/promote-hot-to-warm/index.ts`, `supabase/functions/_shared/__tests__/rateLimiter_test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -rnE "RATE_LIMITS\.(strict|default)" supabase/functions` → 0 linhas
  - [ ] deno check nas três edges → sem erro
  - [ ] `deno test supabase/functions/_shared/__tests__/rateLimiter_test.ts` → 0 falhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] A versão nova da edge aparece como publicada no projeto → versão e horário registrados
  - [ ] Em produção: POST em resolve-media-url com usuário logado e `asset_id` inexistente → 404, e não 500
  - [ ] Inventário atualizado: OBS-A2-01 → resolvido (E022)
  - [ ] Inventário atualizado: N-149 → parcial, fecha em E041; N-299 → parcial, fecha em E077
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar as três edges.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E023 — Corrigir o cartão que diz "ArcFace ativo" sem ninguém migrado

- **Rastreio:** N-066
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E021, E022, E024, E025
- **Objetivo de negócio:** A tela de reconhecimento deixa de anunciar um motor que não está em uso.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D04 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `InsightFaceMigrationBanner.tsx:23-32` mostra "InsightFace ArcFace ativo: todas as pessoas usam 512D" sempre que a contagem pendente é 0, o que inclui banco sem pessoas e erro de consulta. O texto de migração cita 99,8% de precisão. Sem `REPLICATE_API_TOKEN` a edge falha (`_shared/replicate.ts:108`).
- **Escopo, fazer:**
  1. Mostrar "ativo" só com ao menos 1 linha em `face_embeddings` do modelo `arcface_r100_v1` e zero pendentes.
  2. Sem pessoas cadastradas ou com erro na consulta: não renderizar o cartão.
  3. Se a decisão for o motor local, remover o cartão e o botão "Migrar" da aba Face.
  4. Retirar a frase de 99,8%, que é número de laboratório e não deste sistema.
- **Escopo, NÃO fazer:** Não apagar src/lib/insightface nem as edges `insightface-*`: a decisão do motor vem antes.
- **Arquivos/objetos:** `src/components/settings/InsightFaceMigrationBanner.tsx`, `src/components/settings/FaceSettingsTab.tsx`, `src/components/settings/__tests__/InsightFaceMigrationBanner.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Resposta de D04 registrada em `decisoes.md`
  - [ ] `npx vitest run src/components/settings` → casos sem pessoas, erro e migrado passam
  - [ ] `grep -n "99.8" src/components/settings/InsightFaceMigrationBanner.tsx` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /settings, aba Face, sem embeddings gravados o texto "ArcFace ativo" não aparece
  - [ ] Inventário atualizado: N-066 → resolvido (E023)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E024 — Tirar do ar ou corrigir a página pública de preços sem cobrança por trás

- **Rastreio:** N-426
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E022, E023, E025, E026
- **Objetivo de negócio:** Evitar que um visitante leia preço, SSO e SLA que o sistema não vende nem entrega hoje.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D35 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `/precos` é rota pública (`src/App.tsx:243`) sem link no menu. `src/pages/PricingPage.tsx` anuncia Pro a R$ 149 com `href: /auth?plan=pro` (`:55`), SSO SAML, SLA 99.9% e "cobrança proporcional". Não há gateway de pagamento, `plan=` não é lido em nenhum outro arquivo de `src` e SSO/SAML não aparecem no código.
- **Escopo, fazer:**
  1. Se a decisão for (A): trocar o elemento das rotas `/precos` e `/pricing` por `<Navigate to="/" replace />` em `src/App.tsx`.
  2. Remover `src/pages/PricingPage.tsx` e o import `lazy` correspondente.
  3. Se a decisão for (B): deixar os 3 planos como "Sob consulta" e cortar SSO, SLA, cobrança proporcional e o bloco JSON-LD de ofertas.
- **Escopo, NÃO fazer:** Não integrar pagamento, não criar tabela de planos e não mexer na página inicial.
- **Arquivos/objetos:** `src/App.tsx`, `src/pages/PricingPage.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D35 registrada em `decisoes.md`
  - [ ] `grep -rn "R\$ 149\|SLA 99.9\|SSO SAML" src` → 0 linhas
  - [ ] `npm run type-check:strict` → saída sem erro
  - [ ] `npm run build` → conclui com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Abrir `/precos` deslogado: (A) vai para a página inicial; (B) mostra "Sob consulta" sem preço
  - [ ] Inventário atualizado: N-426 → resolvido (E024)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR; nenhum dado muda.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E025 — Trocar o formulário de silences por aviso quando não há Alertmanager

- **Rastreio:** N-327
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E022, E023, E024, E026
- **Objetivo de negócio:** O administrador deixa de ver em Operações um formulário que só devolve erro.
- **Tipo:** código-front · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D01 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/pages/OperationsPage.tsx:574` mostra AlertmanagerSilencesCard, que consulta a edge a cada 30 s (:70-78). A edge lança `alertmanager_url_missing` quando `ALERTMANAGER_URL` não existe (`alertmanager-silence/index.ts:111`), e a auditoria achou a trilha de silences vazia. Não há Alertmanager hospedado; ⚠ confirmar o secret.
- **Escopo, fazer:**
  1. Fazer a edge responder 200 com { configured: false } no list quando `ALERTMANAGER_URL` faltar.
  2. No cartão, com configured false, mostrar só "Alertmanager não conectado" e parar a consulta periódica.
  3. Cobrir em teste os dois estados: não configurado e com silences.
  4. Publicar a edge alertmanager-silence depois do merge.
- **Escopo, NÃO fazer:** Não apagar a edge nem os limites dela: servem se o dono escolher hospedar o monitoramento.
- **Arquivos/objetos:** `src/components/admin/AlertmanagerSilencesCard.tsx`, `supabase/functions/alertmanager-silence/index.ts`, `src/test/components/alertmanagerSilencesCard.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Resposta de D01 registrada em `decisoes.md`
  - [ ] `npx vitest run src/test/components/alertmanagerSilencesCard.test.tsx` → todos passam
  - [ ] GET alertmanager-silence?action=list com JWT de admin e sem o secret → 200 e {"configured":false}
  - [ ] `npm run type-check:strict` → exit 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /operations o cartão mostra "Alertmanager não conectado" e a aba de rede não repete a chamada a cada 30 s
  - [ ] Inventário atualizado: N-327 → resolvido (E025)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter a PR e republicar a edge anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E026 — Corrigir FAQ e guias que prometem câmera USB, precisão, criptografia e uso offline

- **Rastreio:** N-001, N-060, N-068, OBS-A1-02, N-213, N-214, N-221
- **Onda / ordem:** Onda 1 · depois de E005 · paralelizável com E022, E023, E024, E025
- **Objetivo de negócio:** Cliente e agente param de confiar em recurso que o sistema não tem.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D22 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `docs/FAQ.md` promete câmera USB (:80), precisão de 99%/95% (:86-92), vetor e backup cifrados (:190-191) e uso offline (:33-40). `docs/SECURITY.md:41` diz AES-256 para o vetor facial. `AI_MODELS.md:83-92` descreve OCR com Tesseract; a leitura real é por IA. `public/sw.js:1-3` diz que o service worker só serve para aviso push; `MOBILE_GUIDE.md:75-87` ensina cache e background sync.
- **Escopo, fazer:**
  1. FAQ: tirar câmera USB, trocar os percentuais por "ainda não medido neste sistema", corrigir a criptografia e dizer que sem internet a tela não abre, mas alterações feitas com ela aberta entram em fila.
  2. `SECURITY.md`: vetor facial protegido por RLS e consentimento, sem cifra própria hoje.
  3. `AI_MODELS.md`: trocar o Tesseract pelo caminho real (edge analyze-license-plate e `_shared/visionProvider.ts`).
  4. Corrigir a linha 371 de `FUNCIONALIDADES_COMPLETAS.md` e tirar de `MOBILE_GUIDE.md` as seções de offline e de useSwipe.
- **Escopo, NÃO fazer:** Não implementar cache de tela, recusado para não mostrar conteúdo velho; não descrever detalhe de falha.
- **Arquivos/objetos:** `docs/FAQ.md`, `docs/SECURITY.md`, `docs/AI_MODELS.md`, `FUNCIONALIDADES_COMPLETAS.md`, `docs/MOBILE_GUIDE.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D22 registrada em `decisoes.md`
  - [ ] `grep -rn "Tesseract" docs/AI_MODELS.md` → 0 linhas
  - [ ] `grep -nE "USB locais|99%\+|Face encodings criptografados|Alertas offline" docs/FAQ.md` → 0 linhas
  - [ ] `grep -n "registerSW.js" FUNCIONALIDADES_COMPLETAS.md` → 0 linhas
  - [ ] `grep -nE "sync.register|useSwipe" docs/MOBILE_GUIDE.md` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-001, N-060, N-068, OBS-A1-02, N-213, N-214 → resolvido (E026)
  - [ ] Inventário atualizado: N-221 → parcial, fecha em E076
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** git revert do commit da PR.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E027 — Verificar a onda 1 no sistema em produção

- **Rastreio:** IDs das etapas E006 a E026 (42 itens, ver a matriz)
- **Onda / ordem:** Onda 1 · depois de E006 a E026 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** O que a tela, a página pública e os guias dizem passa a ser verdade.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a onda 1. O texto "Em produção" de cada etapa é o que precisa ser visto funcionando, junto, na mesma versão do site.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção contém o merge de todas as etapas concluídas da onda (sha da Vercel e versão das edges).
  2. Repetir o item "Em produção" de: E006, E008, E009, E010, E011, E012, E013, E014, E015, E016, E017, E018, E019, E020, E021, E022, E023, E024, E025.
  3. Para cada falha, reabrir a etapa de origem com a evidência; etapa sem decisão do dono fica ⛔ com o número da decisão.
- **Escopo, NÃO fazer:** Não corrigir nada aqui e não gravar dado de teste em produção além do que cada etapa já autoriza.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] Tabela com 19 linhas (uma por etapa da lista) → cada uma com "ok" e evidência, ou ⛔ e motivo
  - [ ] `gh run list --branch main --limit 5` → 0 falhas nos dois checks obrigatórios
  - [ ] Coluna status do CSV preenchida para todas as etapas da onda → 0 vazias
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer: só leitura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
