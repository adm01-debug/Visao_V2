# Onda 6: Câmera real de ponta a ponta (parte 3 de 3)

### E152 — Medir velocidade, travamento e acerto da IA com a primeira câmera real

- **Rastreio:** N-120, N-111, N-121
- **Onda / ordem:** Onda 6 · depois de E005, E150 · paralelizável com E151, E154, E155, E156
- **Objetivo de negócio:** Os números de desempenho da IA passam a ser fato e definem se vale reescrever o processamento.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `docs/AI_ML_GUIDE.md:69-73` promete 15 a 30 FPS e 95% de precisão sem medição. A detecção roda na thread da tela (`useMLModels.ts` e `useFaceAPI.ts`, sem Worker). Já existem instrumentos: VisionMetricsAuditCard em /stream-settings, com latência por estágio, e /evaluation, que calcula acerto a partir de revisões humanas.
- **Escopo, fazer:**
  1. Com 1 câmera real em /stream-settings, coletar por 30 min latência p50 e p95 e quadros por segundo.
  2. Gravar o desempenho do Chrome por 60 s e anotar as tarefas acima de 200 ms causadas pela detecção.
  3. Revisar 100 detecções em /evaluation e anotar precisão e falsos positivos.
  4. Se tarefas acima de 200 ms passarem de 5% do tempo: propor o Worker em etapa própria; se não: fechar a N-111.
- **Escopo, NÃO fazer:** Não usar vídeo de teste nem cenário simulado. Não escrever o Worker nesta etapa.
- **Arquivos/objetos:** `docs/estado/08-RUNTIME.md`, `docs/AI_ML_GUIDE.md`, `src/hooks/useMLModels.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] tabela em `docs/estado/08-RUNTIME.md` com p50, p95, FPS e percentual de tarefas longas → preenchida e datada
  - [ ] select count(*) from `detection_reviews` criadas na janela da medição → 100 ou mais
  - [ ] N-111 no documento de estado → fechada ou com etapa aberta, com o número que decidiu
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Em produção: os números vêm da câmera real em produção, com data, câmera e navegador anotados
  - [ ] Inventário atualizado: N-111 → resolvido (E152)
  - [ ] Inventário atualizado: N-120 → parcial, fecha em E178; N-121 → parcial, fecha em E177
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Reverter a nota no documento.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E153 — Coletar no servidor o consumo de banda de cada câmera

- **Rastreio:** N-338
- **Onda / ordem:** Onda 6 · depois de E150 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** A tela de consumo de banda passa a mostrar número real e aponta câmera que satura o link.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `src/hooks/useBandwidthMonitor.ts` lê `camera_bandwidth_samples` e só o navegador poderia inserir; nenhuma edge escreve nela. A edge stream-health-probe já percorre as câmeras por cron, e `mediamtx-proxy/index.ts:121` já lê /v3/paths/list do MediaMTX. ⚠ confirmar `MEDIAMTX_API_URL` em produção e bytesReceived na versão 1.18.2.
- **Escopo, fazer:**
  1. Criar migration com a coluna `bytes_total` (contador acumulado) em `camera_bandwidth_samples` e o rollback.
  2. Em stream-health-probe, se `MEDIAMTX_API_URL` existir, ler os paths e casar cam_`<id>` com a câmera.
  3. Inserir amostra com a diferença desde a última leitura e a janela real em segundos; contador menor que o anterior vira ponto de partida.
  4. Sem MediaMTX configurado, seguir sem amostra e sem erro; testar reinício do contador e câmera sem path.
- **Escopo, NÃO fazer:** Não estimar valor quando faltar a leitura anterior; não expor a API do MediaMTX ao navegador.
- **Arquivos/objetos:** `supabase/migrations/<data>_bandwidth_bytes_total.sql` (novo), `supabase/functions/stream-health-probe/index.ts`, `supabase/functions/_shared/bandwidthSample.ts` (novo), `supabase/functions/_shared/__tests__/bandwidthSample.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] Estado anterior registrado (definição atual ou contagem de linhas) antes de aplicar
  - [ ] `npm run check:migrations` → exit 0
  - [ ] `deno test supabase/functions/_shared/__tests__/bandwidthSample.test.ts` → 0 falhas
  - [ ] select count(*) from `camera_bandwidth_samples` where `sampled_at` > now() - interval '1 hour' com 1 câmera ativa → maior que 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: /bandwidth-monitor mostra pelo menos uma amostra recente de uma câmera conectada
  - [ ] Inventário atualizado: N-338 → resolvido (E153)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Republicar a edge anterior; a coluna nova pode ficar vazia ou ser removida pelo rollback.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E154 — Servir os modelos de rosto pelo próprio site em vez de um CDN de terceiro

- **Rastreio:** N-119
- **Onda / ordem:** Onda 6 · depois de E005 · paralelizável com E151, E152, E155, E156
- **Objetivo de negócio:** O reconhecimento facial não para se um site de terceiros sair do ar ou mudar o arquivo.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D24 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/config/models_config.ts:17-22` usa source 'cdn' (cdn.jsdelivr.net, repositório de outra pessoa); public/models só tem README. `useFaceAPI.ts:83-86` carrega tinyFaceDetector, faceLandmark68Net e faceRecognitionNet, cerca de 6,8 MB. getModelUrl já sabe trocar para /models.
- **Escopo, fazer:**
  1. Baixar da versão 0.22.2 só os arquivos dos 3 modelos usados, conferir o SHA-256 e guardar os hashes no README da pasta.
  2. Trocar source para 'local' e ajustar `models_config.test.ts`.
  3. Criar teste que confere se os arquivos citados nos manifestos existem em public/models.
- **Escopo, NÃO fazer:** Não baixar ssdMobilenetv1, expressão nem idade: não são usados. Não tirar o jsdelivr do CSP aqui: outra peça pode depender dele.
- **Arquivos/objetos:** `src/config/models_config.ts`, `src/config/models_config.test.ts`, `public/models/README.md`, `public/models/*` (novos)
- **Checklist de conclusão:**
  - [x] Resposta de D24 registrada em `decisoes.md` — opção (A), modelos no próprio site
  - [x] `npx vitest run src/config/models_config.test.ts` → 6/6 (inclui conferir cada manifesto e os shards que ele cita em `public/models`)
  - [x] `sha256sum` de `public/models/*` → 7/7 OK contra a tabela do README
  - [x] `du -sm public/models` → **7** (7.023.338 bytes, dentro do limite de 8 MB)
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /face-recognition, a aba Rede mostra os modelos vindos de /models com 200 e nenhum pedido a cdn.jsdelivr.net
  - [ ] Inventário atualizado: N-119 → parcial, fecha em E178
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Voltar source para 'cdn'.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E155 — Cadastrar o rosto com o mesmo modelo que faz o reconhecimento

- **Rastreio:** N-061, N-065, N-367
- **Onda / ordem:** Onda 6 · depois de E005 · paralelizável com E152, E154, E157, E158
- **Objetivo de negócio:** Pessoa cadastrada passa a ser reconhecida na câmera.
- **Tipo:** código-front · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** O reconhecimento compara o descritor do face-api tirado do quadro (`useRealtimeRecognition.ts:105-146`). No cadastro, detectFaces já devolve esse descritor, mas `PersonFormDialog.tsx:110` o descarta e grava o vetor da edge generate-face-encoding, escrito por um modelo de linguagem. São réguas diferentes, então não há acerto possível. `useFaceDetection.ts:89-90` ainda fixa confiança 0,9 e qualidade 0,8.
- **Escopo, fazer:**
  1. No cadastro, usar firstFace.encoding (128 números) do face-api; sem rosto ou sem modelo, recusar com motivo. Trocar 0,9 e 0,8 pela nota real da detecção.
  2. Gravar em `encoding_version` um valor novo, por exemplo face-api-128-local, e na galeria aceitar só essa versão, avisando quantas pessoas precisam refazer a foto.
  3. Remover a chamada e a pasta generate-face-encoding; apagar a edge publicada só depois do merge e com aprovação.
  4. Criar testes de useFaceDetection e useStorage e do formulário de cadastro.
- **Escopo, NÃO fazer:** Não reaproveitar nem apagar vetor antigo; não gravar vetor sem consentimento registrado.
- **Arquivos/objetos:** `src/hooks/useFaceDetection.ts`, `src/hooks/useRealtimeRecognition.ts`, `src/lib/faces/localFaceMatch.ts`, `src/components/people/PersonFormDialog.tsx`, `supabase/functions/generate-face-encoding/index.ts`, `src/hooks/useStorage.ts`, `src/hooks/__tests__/useFaceDetection.test.tsx` (novo), `src/hooks/__tests__/useStorage.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D04 registrada em `decisoes.md`
  - [ ] `npx vitest run src/lib/faces src/hooks/__tests__/useFaceDetection.test.tsx src/hooks/__tests__/useStorage.test.tsx` → todos passam
  - [ ] `grep -rn "generate-face-encoding" src` → 0 linhas
  - [ ] Teste do formulário → `face_encoding.encoding` igual ao descritor local, com 128 números
  - [ ] Teste com 2 fotos da mesma pessoa e 1 de outra (imagens de uso livre) → casa e não casa
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Cadastrar uma pessoa e abrir /face-recognition com a webcam mostra o nome dela
  - [ ] Inventário atualizado: N-061, N-065, N-367 → resolvido (E155)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert e novo deploy de generate-face-encoding.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E156 — Usar no reconhecimento ao vivo a configuração salva pelo usuário

- **Rastreio:** N-062
- **Onda / ordem:** Onda 6 · depois de E012, E155 · paralelizável com E154, E157, E158, E159
- **Objetivo de negócio:** Ajustar a sensibilidade em Configurações muda o resultado na câmera.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** `LiveFaceRecognition.tsx:47-52` começa sempre com limiar 0,6, 2 s e aviso de desconhecido desligado; `useMultiCameraRecognition.ts:30` também fixa 0,6. A linha salva em `face_recognition_configs` não é lida por nenhum dos dois (só a tela de Configurações e useSchemeCatalog a consultam).
- **Escopo, fazer:**
  1. Criar useFaceRecognitionConfig: lê a linha da câmera; sem ela, a global (`camera_id` nulo); sem ela, os padrões atuais.
  2. Aplicar enabled, limiar, máximo de rostos, aviso de desconhecido e cooldown nos dois componentes.
  3. Mudança feita no painel da tela vale só para a sessão e diz isso ao usuário.
  4. Testar precedência câmera, global e padrão.
- **Escopo, NÃO fazer:** Não criar tabela nem gravar automaticamente ao mover o controle.
- **Arquivos/objetos:** `src/hooks/useFaceRecognitionConfig.ts` (novo), `src/hooks/__tests__/useFaceRecognitionConfig.test.tsx` (novo), `src/components/LiveFaceRecognition.tsx`, `src/hooks/useMultiCameraRecognition.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] `npx vitest run src/hooks/__tests__/useFaceRecognitionConfig.test.tsx` → 3 casos passam
  - [ ] `grep -n "matchThreshold: 0.6" src/components/LiveFaceRecognition.tsx` → 0 linhas
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: Salvar limiar 0,8 em /settings e abrir /face-recognition: o controle já aparece em 80%
  - [ ] Inventário atualizado: N-062 → resolvido (E156)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** git revert do commit da PR; a Vercel republica o front anterior.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E157 — Ligar a leitura de placas ao acompanhamento contínuo de câmera

- **Rastreio:** N-122
- **Onda / ordem:** Onda 6 · depois de E005, E150 · paralelizável com E155, E156, E158, E159
- **Objetivo de negócio:** A câmera do portão passa a ler placas sozinha, sem alguém clicar em analisar.
- **Tipo:** código-front · **Risco:** R2 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** D25 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** `src/lib/vision/cameraObservada.ts:75-76` monta o ciclo só com rosto. `processors/index.ts:294` já tem createPlateRun e a cadência de placa, mas nenhum PlateBackend existe. A função analyze-license-plate só é chamada na tela manual (`LicensePlateRecognition.tsx:47`). O ciclo roda em /stream-settings enquanto a tela está aberta.
- **Escopo, fazer:**
  1. Criar criarPlateBackend em `cameraPipelines.ts` chamando analyze-license-plate, com reader llm e erro declarado quando faltar imagem.
  2. Permitir escolher por câmera quais leituras rodam (rosto, placa) e passar ao buildProcessorRegistry.
  3. Respeitar a cadência existente e mostrar no cartão o número de chamadas feitas.
  4. Cobrir com teste: resposta malformada vira falha, nunca lista vazia; placa desligada faz zero chamadas.
- **Escopo, NÃO fazer:** Não ligar placa por padrão: cada leitura é uma chamada paga. Não alterar a função analyze-license-plate nem criar o de mapa de calor.
- **Arquivos/objetos:** `src/lib/vision/cameraPipelines.ts`, `src/lib/vision/cameraObservada.ts`, `src/hooks/useVisionDashboard.ts`, `src/pages/StreamSettingsPage.tsx`, `src/lib/vision/__tests__/cameraPipelines.test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D25 registrada em `decisoes.md`
  - [ ] `npx vitest run src/lib/vision` → 0 falhas
  - [ ] `grep -n "criarPlateBackend" src/lib/vision/cameraObservada.ts` → 1 linha ou mais
  - [ ] `npm run type-check:strict` → sai com código 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Publicação da Vercel READY no sha do merge → id registrado
  - [ ] Em produção: em /stream-settings, com placa ligada e um carro na cena, o cartão mostra a leitura; com placa desligada, a aba Rede não tem analyze-license-plate
  - [ ] Inventário atualizado: N-122 → resolvido (E157)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Reverter o commit; o ciclo volta a só rosto.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E158 — Medir se a IA reconhece EPI antes de usar para cobrar alguém

- **Rastreio:** N-071, N-072
- **Onda / ordem:** Onda 6 · depois de E005, E010 · paralelizável com E156, E157, E159, E160
- **Objetivo de negócio:** Decidir com número se o controle de EPI pode ser ligado na operação.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D18 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Sem modelo próprio, o detector local responde unknown (`usePPELocalML.ts:14-31`) e toda a detecção depende da IA de visão via analyze-image (`usePPEVisionAI.ts:12`). Nunca se mediu acerto para capacete, colete, óculos, máscara, luvas e botas.
- **Escopo, fazer:**
  1. Reunir fora do repositório 60 fotos de uso livre: 10 por item, metade com e metade sem.
  2. Script chama a edge com o mesmo prompt da tela e calcula acerto, falso "sem EPI" e tempo por item.
  3. Item com falso "sem EPI" até 5% fica liberado; acima disso, recomendar deixá-lo desligado em `ppe_configs`.
  4. Levar o quadro para a decisão D18.
- **Escopo, NÃO fazer:** Não usar foto de funcionário sem autorização; não treinar modelo nesta etapa.
- **Arquivos/objetos:** `scripts/medir-epi.mjs` (novo), `docs/estado/medicao-epi.md` (novo)
- **Checklist de conclusão:**
  - [ ] Resposta de D18 registrada em `decisoes.md`
  - [ ] `node scripts/medir-epi.mjs <pasta>` → tabela com 6 itens e 2 percentuais por item
  - [ ] Documento lista item a item: liberar ou manter desligado
  - [ ] `git ls-files docs/estado | grep -iE "\.(jpg|png)$"` → 0 linhas novas
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
  - [ ] Inventário atualizado: N-071, N-072 → resolvido (E158)
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** git revert do commit do documento e do script.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E159 — Fazer a gravação contínua aparecer no sistema

- **Rastreio:** N-086
- **Onda / ordem:** Onda 6 · depois de E140, E150 · paralelizável com E155, E156, E157, E158
- **Objetivo de negócio:** O vídeo gravado pode ser achado, assistido e apagado no prazo pelo próprio sistema.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D17 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** No stack Swarm, `docker/upload-segment.sh` manda cada segmento ao bucket e apaga o local, sem registrar em `media_assets`: o app, a retenção e o tiering não sabem que o arquivo existe. workers/media-uploader usa a edge upload-media, que registra (:125), mas não faz parte do stack.
- **Escopo, fazer:**
  1. Trocar no compose o sidecar rclone pelo worker media-uploader, com o código montado e imagem fixada.
  2. Ajustar a pasta cam_`<id>` para o `camera_id` que upload-media espera.
  3. Manter recordDeleteAfter como proteção de disco e prova de vida do worker.
  4. Ligar gravação só nas câmeras com `recording_configs` ativo.
- **Escopo, NÃO fazer:** Não ligar gravação de todas as câmeras de uma vez; não usar `service_role` no worker.
- **Arquivos/objetos:** `docker/docker-compose.mediamtx.swarm.yml`, `workers/media-uploader/index.mjs`, `workers/media-uploader/README.md`, `docker/README.mediamtx.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D17 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] 10 minutos gravando 1 câmera → `media_assets` ganha linhas dessa câmera
  - [ ] Parar o worker 5 minutos e religar → nenhum segmento perdido
  - [ ] `node --check workers/media-uploader/index.mjs` → sai 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: select count(*), max(`created_at`) from `media_assets` cresce enquanto a câmera grava
  - [ ] Inventário atualizado: N-086 → resolvido (E159)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** Voltar o compose anterior com docker stack deploy.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E160 — Empacotar o uploader que registra as gravações no sistema

- **Rastreio:** N-407
- **Onda / ordem:** Onda 6 · depois de E150 · paralelizável com E155, E156, E157, E158
- **Objetivo de negócio:** Gravação contínua aparece na linha do tempo, e não só num disco remoto que a tela não vê.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar ou mergear
- **Decisão pendente:** D34 (sem resposta, seguir o caminho seguro da decisão)
- **Contexto mínimo:** Há dois uploaders. `docker-compose.mediamtx.swarm.yml:88` usa rclone e manda para o R2 sem criar linha em `media_assets`, tabela que o playback lê (`resolve-media-url/index.ts:165`). `workers/media-uploader/index.mjs` envia pela edge upload-media, que registra (:164), mas só tem docker run no README. `SERVICE_JWT` é de usuário; ⚠ confirmar validade e renovação.
- **Escopo, fazer:**
  1. Com a escolha do dono, criar `docker-compose.recording.yml`: mediamtx 1.18.2 com `mediamtx-recording.yml` e media-uploader com volume compartilhado.
  2. Dar ao worker um healthcheck por arquivo de batimento, como o do rclone.
  3. Definir a renovação do `SERVICE_JWT` e o que ocorre quando expira: manter o segmento e registrar o erro.
  4. Publicar um vídeo sintético com `docker/pilot-synthetic-camera.sh` e conferir 1 segmento de ponta a ponta.
- **Escopo, NÃO fazer:** Não rodar os dois uploaders na mesma pasta: um apaga o arquivo antes de o outro enviar.
- **Arquivos/objetos:** `docker/docker-compose.recording.yml` (novo), `workers/media-uploader/index.mjs`, `workers/media-uploader/README.md`, `docker/README.mediamtx.md`, `docker/pilot-synthetic-camera.sh`
- **Checklist de conclusão:**
  - [ ] 🔄 Evidência reconfirmada na `main` do dia; se já resolvido, fechar como "resolvido por terceiros" com prova
  - [ ] Resposta de D34 registrada em `decisoes.md`
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar ou mergear
  - [ ] `docker compose -f docker/docker-compose.recording.yml config` → exit 0
  - [ ] após 2 min com a câmera sintética: select count(*) from `media_assets` do dia → maior que 0
  - [ ] `SERVICE_JWT` inválido → arquivo local continua no volume e o log mostra failed maior que 0
  - [ ] PR mergeada na `main`, com os 2 checks obrigatórios verdes
  - [ ] Em produção: um segmento da câmera sintética abre pela tela de gravações
  - [ ] Inventário atualizado: N-407 → resolvido (E160)
- **Evidência a anexar:** link da PR e saídas do checklist, id do deploy ou da aplicação.
- **Rollback:** docker compose down; os segmentos já enviados ficam no storage.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.

### E161 — Verificar a onda 6 no sistema em produção

- **Rastreio:** IDs das etapas E132 a E160 (35 itens, ver a matriz)
- **Onda / ordem:** Onda 6 · depois de E132 a E160 · paralelizável com nenhuma (sequencial)
- **Objetivo de negócio:** A primeira câmera de verdade entra, grava, analisa e avisa.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** Fecha a onda 6. O texto "Em produção" de cada etapa é o que precisa ser visto funcionando, junto, na mesma versão do site.
- **Escopo, fazer:**
  1. Confirmar que a publicação de produção contém o merge de todas as etapas concluídas da onda (sha da Vercel e versão das edges).
  2. Repetir o item "Em produção" de: E132, E133, E134, E135, E136, E137, E139, E140, E141, E142, E143, E144, E145, E146, E147, E148, E149, E150, E151, E152, E153, E154, E155, E156, E157, E159, E160.
  3. Para cada falha, reabrir a etapa de origem com a evidência; etapa sem decisão do dono fica ⛔ com o número da decisão.
- **Escopo, NÃO fazer:** Não corrigir nada aqui e não gravar dado de teste em produção além do que cada etapa já autoriza.
- **Arquivos/objetos:** `docs/plano-execucao-2026-12-25/plano_200_etapas.csv`
- **Checklist de conclusão:**
  - [ ] Tabela com 27 linhas (uma por etapa da lista) → cada uma com "ok" e evidência, ou ⛔ e motivo
  - [ ] `gh run list --branch main --limit 5` → 0 falhas nos dois checks obrigatórios
  - [ ] Coluna status do CSV preenchida para todas as etapas da onda → 0 vazias
  - [ ] Resultado registrado no plano, com a decisão de fluxo: seguir ou fechar o item
  - [ ] PR do registro mergeada, com os 2 checks obrigatórios verdes
- **Evidência a anexar:** link da PR e saídas do checklist.
- **Rollback:** Não há o que desfazer: só leitura.
- **Se travar:** marcar ⛔ com o motivo; não pular nem ampliar o escopo.
