# Changelog

## [2026-11-27] - Exclusão de conta: dado biométrico, binário no Storage e trilha de auditoria (fix)

### Fixed

- **Configuração biométrica sobrevivia à exclusão.** `face_recognition_configs.user_id` é `NOT NULL` e **não** tem
  FK para `auth.users`; a única cascata vem de `camera_id → cameras ON DELETE CASCADE`. Uma preferência salva sem
  câmera associada (tela de Configurações) ficava órfã depois da conta apagada — dado biométrico residual de um
  titular que pediu exclusão. A migration `20261127140000_delete_user_data_lgpd_storage_e_trilha.sql` passa a
  apagar `face_recognition_configs` por `user_id` dentro de `delete_user_data`.
- **Os arquivos do usuário continuavam no Storage.** Apagar linhas de `storage.objects` por SQL não remove o
  binário; `avatars/{user_id}/avatar.*`, `camera-clips/{user_id}/{camera_id}/*`,
  `camera-snapshots/{user_id}/{camera_id}/*`, `camera-continuous/{user_id}/{camera_id}/*` e
  `site-plans/{user_id}/*` permaneciam acessíveis por URL. `delete-my-account` agora **enumera** os objetos
  (`collectAllUserStorage`), roda a RPC, **remove** o que foi enumerado (`removeUserStoragePaths`) e só então
  chama `auth.admin.deleteUser`. A enumeração tem de vir antes do SQL porque `media_assets`/`site_plans` são
  quem guarda o caminho dos binários — depois do `DELETE` ninguém mais sabe o que apagar. A remoção é
  best-effort: o banco já foi limpo, então abortar ali trocaria "arquivo órfão" por "conta fantasma que não
  sai"; a falha vira log com os caminhos residuais. Falha na enumeração ou na RPC aborta **antes** de destruir
  qualquer coisa, então a conta continua íntegra e o titular pode tentar de novo.
  Bucket `faces` fica fora: os objetos são gravados como `faces/{arquivo}`, sem o dono no caminho, e o heap
  pode conter rosto de terceiros — não há atribuição possível por prefixo.
- **A trilha de auditoria era apagada para destravar o `auth.admin.deleteUser`.** `alertmanager_silences_audit`
  tinha `actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` e RLS sem `DELETE`: a única
  forma de liberar a FK era um `DELETE` privilegiado, ou seja, o direito ao esquecimento virava bypass de
  auditoria. Agora a FK é `ON DELETE SET NULL`, `delete_user_data` **anonimiza** a linha
  (`actor_user_id`, `actor_email`, `ip_address`, `user_agent`, `comment` e `justification` = `NULL`) e preserva
  ação, matchers, duração, status e horário — a evidência de que o silenciamento ocorreu continua existindo,
  sem nada que identifique a pessoa ou que ela tenha digitado.

### Added

- **Ordem de publicação.** As duas migrations (`20261126233000` e `20261127140000`) precisam estar aplicadas
  **antes** de a Edge Function `delete-my-account` subir: é ela — não a tela — quem chama a RPC
  `delete_user_data`, e a segunda versão da migration é quem a recria. Edge Function nova com banco antigo
  devolve `function does not exist` e aborta antes de apagar qualquer coisa (a chamada à RPC antecede a
  remoção no Storage). O inverso **não** é inofensivo: a Edge antiga chama a mesma RPC `delete_user_data`
  (ela existe desde `20260513172507`) e concluiria a exclusão **sem limpar o Storage**. Por isso o card de
  exclusão de conta só deve ser habilitado junto com a Edge atualizada — regra documentada aqui para que ninguém
  habilite a tela primeiro. Hoje o card é o único chamador de `delete-my-account`, então ninguém usa o caminho
  antigo antes do deploy da Edge nova.
- `supabase/functions/_shared/storagePurge.ts` + `__tests__/storagePurge_test.ts` (13 testes Deno: avatar
  direto, subpastas de clipes, pasta vazia, bucket inexistente, erro real de listagem, erro real de remoção,
  paginação acima de 1000 itens, dois buckets, enumeração sem remoção, remoção exata do enumerado, falha em um
  bucket sem abortar os demais, falha em um lote sem abortar os seguintes e cobertura da lista de buckets).
  A remoção é tolerante a falha parcial: cada bucket e cada lote falham de forma independente e o que não foi
  confirmado volta em `failures` (bucket, caminhos e motivo) para a Edge Function registrar no log — sem isso,
  o primeiro erro deixava os arquivos dos buckets seguintes sem nem uma tentativa, e o titular já tinha perdido
  o acesso para repetir.
- `tests/rls/delete-account-lgpd.sql` + `scripts/check-delete-account-lgpd.mjs` (`npm run db:check:delete-account`,
  encadeado em `db:check:all`): transação com `ROLLBACK` que cria um titular, semeia auditoria privilegiada,
  câmera, configuração biométrica, notificação e trilha de silenciamento **com todos os campos pessoais
  preenchidos**, chama a RPC como `service_role` e confere 8 pontos — incluindo que a trilha comum permanece,
  que a de silenciamento permanece com `actor_user_id`/`actor_email`/`ip_address`/`user_agent`/`comment`/
  `justification` nulos e que o `DELETE FROM auth.users` não é mais bloqueado por FK.
- `scripts/README.md` documenta a família `db:check:*`: o que é guardrail, quais invariantes cobrem e a regra
  de que um guardrail novo precisa entrar em `package.json` **e** na tabela.
- **O guardrail sabe distinguir banco atrasado de regressão.** Ele valida o banco apontado por
  `SUPABASE_DB_URL` (o estado real), não as migrations do repositório. Quando
  `alertmanager_silences_audit.actor_user_id` ainda não é anulável — coluna ausente ou `NOT NULL` — o script
  sai com código 3 e a mensagem "BANCO ATRASADO ... Isto não é regressão de código", em vez de estourar no
  `UPDATE` de anonimização e parecer bug. As migrations da PR precisam estar aplicadas no banco alvo.

## [2026-11-26] - Exclusão de conta: o botão existia, o caminho não (fix)

### Fixed

- **`delete_user_data` abortava antes de apagar qualquer coisa quando chamada pela Edge Function.**
  `delete-my-account` roda com a service role, e nesse contexto `auth.uid()` é `NULL`. A função é
  `SECURITY DEFINER` e usava `auth.uid()` como identidade da auditoria — o `INSERT INTO audit_logs(user_id, ...)`
  violava `audit_logs.user_id NOT NULL` (coluna NOT NULL confirmada no banco) e a transação inteira desfazia.
  Efeito prático: o direito de exclusão nunca funcionou; o titular recebia erro e nada era apagado. A migration
  `20261126233000_delete_user_data_identidade_privilegiada.sql` passa a usar
  `coalesce(auth.uid(), _target_user_id)` e registra `privileged_path` no JSON de auditoria. O guard de
  autorização continua igual para JWT de terceiros (validado: chamada com claim de outro usuário devolve
  "Acesso negado. Você só pode excluir sua própria conta.").
- **A conta ficava meio-excluída por causa de FKs sem `ON DELETE CASCADE`.** `alertmanager_silences_audit.actor_user_id`
  é `ON DELETE RESTRICT` + `NOT NULL`; com uma única linha de auditoria de silenciamento, o
  `auth.admin.deleteUser` falhava com `23503` **depois** de os dados já terem sido apagados (reproduzido em
  conta descartável). A função agora limpa `alertmanager_silences_audit`, `ppe_configs`, `ppe_zones`,
  `ppe_violations` e `test_mode_sessions.created_by` antes do delete da Auth.
- **Dados do titular ficavam para trás fora do caminho de cascade.** `behavior_analyses` guarda análise
  comportamental com `image_url` e tinha 100 linhas reais de um único titular no banco, sem cascatear de
  lugar nenhum e sem estar na lista da função; passou a ser apagada explicitamente. A mesma auditoria
  apontou `camera_bandwidth_hourly`, que é uma **view** sobre `camera_bandwidth_samples` (esta sim
  cascateia por `cameras`) — o `DELETE` nela abortava a transação, descoberto no teste com conta real.

### Changed

- `AccountDeletionCard` sai de `/security` (rota com `minRole="manager"`) e passa a viver em **Meu Perfil**
  (`/profile`), que não tem restrição de papel — `operator` e `viewer` também são titulares de dados e
  precisam conseguir exercer o direito de exclusão.

## [2026-11-26] - Direito de exclusão da conta passa a existir na interface (feat)

### Added

- **`delete-my-account` era uma edge function sem consumidor.** A função apagava a conta em cascata
  (`delete_user_data`) desde a onda de LGPD, mas só era exercível por fora do produto: nenhum botão,
  nenhuma tela. Quem quisesse eliminar a própria conta precisava pedir para alguém com acesso ao banco.
  Agora **Meu Perfil** (`/profile`) traz o card "Excluir minha conta", com diálogo que exige
  digitar `EXCLUIR` para confirmar, aviso explícito do que é apagado (câmeras, gravações, máscaras, alertas
  e histórico, sem recuperação) e encerramento de sessão + redirecionamento para `/auth` quando termina.

### Changed

- `src/components/security/AccountDeletionCard.tsx` (novo) chama o endpoint já deployado
  `supabase.functions.invoke('delete-my-account', { method: 'POST' })`, humaniza o erro do servidor com
  `humanizeFunctionError` e **não** encerra a sessão quando a exclusão falha, para o usuário não ficar
  logado em uma conta meio-apagada.
- Exportado no barrel `src/components/security/index.ts` e montado em `src/pages/ProfilePage.tsx`.
- Cobertura em `src/components/__tests__/AccountDeletionCard.test.tsx`: confirmação exata exigida,
  caminho de sucesso (invoke → signOut → `/auth`) e caminho de falha (erro exibido, sessão preservada).

## [2026-11-27] - Manual de regras de negócio volta para a `main` (chore)

### Added

- **`docs/contexto/regras/manual/` de volta na `main`.** A pasta tinha ficado só na branch gerada `contexto`,
  então quem clonava a `main` não tinha onde escrever regra de negócio e o gerador seguia relatando
  "Nenhuma regra manual em `manual/`". Voltam o `README.md` (como o diretório é lido pelo gerador) e o
  `TEMPLATE-regras-de-negocio.md` (modelo de atores, entidades, estados, prazos e exceções). O texto do
  template agora deixa explícito que só os `.md` reais contam: `README.md` e arquivos `TEMPLATE*` são
  ignorados por `scripts/regras_negocio/generate.py`.

## [2026-11-27] - E2E destravado: canal realtime sem colisão e área rolável focável (fix)

### Fixed

- **Assinaturas realtime se derrubavam entre instâncias do hook.** O canal era nomeado só com `user.id` e
  um sufixo de `Date.now()`: duas instâncias montadas no mesmo milissegundo (StrictMode, troca de câmera,
  página com mais de um consumidor) geravam o mesmo nome e o Supabase Realtime recusava a segunda inscrição —
  a lista de máscaras parava de se atualizar sem erro visível. Agora o nome soma um contador incremental por
  instância, então cada montagem tem canal próprio e o `removeChannel` do cleanup não derruba o vizinho.
- **Região rolável não era alcançável por teclado.** `SwipeableView` renderizava a área de rolagem sem
  `tabIndex`, o que reprova WCAG 2.1.1 (`scrollable-region-focusable`) e impedia navegação por setas em quem
  usa teclado. A prop passou a ser herdada de `React.HTMLAttributes<HTMLDivElement>` e repassada ao `div`.

## [2026-11-26] - Editor de máscaras reflete a escrita na hora (fix)

### Fixed

- **Salvar ou remover máscara não aparecia na lista.** `create`, `update`, `toggle` e `remove` de
  `useMotionMasks` só falavam com o banco: a lista de `/motion-masks` e o contador "Máscaras desta câmera" só
  mudavam na leitura seguinte — até `MASK_REFRESH_MS` (15 s) depois, ou ao reabrir a página. Agora a própria
  escrita aplica a mudança na lista já carregada, sem consulta extra.
- `create` só entra na lista quando a máscara é da câmera selecionada (e entra no topo, acompanhando a ordem `created_at` desc); remoção que falha no banco mantém a
  máscara na tela, e `toggle` só muda o item depois da confirmação da escrita.
- `/motion-masks` passa a ter edição da máscara existente (nome, regra e sensibilidade) pelo botão de lápis de cada
  linha. O hook já expunha `update` sem nenhum consumidor: a operação existia e era inalcançável pela interface.
  O desenho do polígono continua sendo feito no editor acima (criar máscara nova).

## [2026-11-26] - Máscaras de movimento passam a redigir o quadro analisado pela IA (fix)

### Fixed

- **`motion_masks` era configuração morta.** A tabela, o editor em `/motion-masks` e a regra include/exclude
  em `public.point_triggers_motion()` existiam desde a onda de PTZ, mas nenhum consumidor aplicava a máscara:
  o quadro capturado pelo player ia inteiro para `analyze-image` e as detecções, a contagem de pessoas e os
  alertas continuavam saindo de dentro da área mascarada. Agora o próprio frame é redigido antes do envio — a
  área mascarada chega preta à IA, sem detecção possível.

### Changed

- Nova camada `src/lib/motionMaskRedaction.ts` monta o plano de máscaras habilitadas e pinta o quadro no canvas
  de captura (`src/components/VideoStreamPlayer.tsx`, `getMaskedFrameForAnalysis`). Câmera **sem** máscara
  habilitada desenha o quadro exatamente como antes; `exclude` prevalece e, havendo `include`, só o interior dele
  é analisado — mesma semântica de `point_triggers_motion`, agora valendo para o caminho que o usuário executa
  (player → `analyze-image`).
- A redação vale **só** para a análise: o buffer de replay (`getFrameForAnalysis`, consumido por
  `AlertReplayPlayer`) continua guardando o quadro original, para a evidência do alerta não perder justamente a
  área mascarada que o operador quer revisar.
- Coordenadas normalizadas (0..1) da máscara viram pixels no canvas, então a redação independe da resolução do
  stream e de qualquer recorte enviado à IA. O canvas é a única autoridade sobre a regra: `point_triggers_motion`
  segue existindo para consultas SQL, mas não participa do caminho de análise.
- `useMotionMasks` relê as máscaras a cada `MASK_REFRESH_MS` (15 s) e ao voltar o foco para a aba: `motion_masks`
  não está na publicação `supabase_realtime`, então o canal `postgres_changes` do hook não entrega nada. A
  releitura de fundo é silenciosa (não troca a tela por "Carregando..." nem repete toast) e, se ela falhar, as
  máscaras já carregadas continuam valendo — zerar a lista faria a IA voltar a analisar a área excluída.
- `src/lib/frameCapture.ts` centraliza a captura do player com o destino explícito (`analysis` = redigido,
  `replay` = original), para que os dois caminhos não possam ser trocados sem aparecer no código.

## [2026-11-26] - Treze telas sem entrada no menu agora são alcançáveis (feat)

### Added

- **O menu expõe telas que só existiam digitando a URL.** A sidebar (`src/components/sidebar/config/categories.ts`)
  e a gaveta mobile (`src/components/navigation/bottomNavData.ts`) passam a listar 13 páginas já roteadas em
  `src/App.tsx` mas sem nenhum link: saúde dos streams, consumo de banda, máscaras de movimento, timelapse,
  agendamentos, alertas de evento, timeline de alertas, avaliação de detecções, agentes locais, parâmetros
  de alerta de stream, operações, uso da API e relatórios CSP. Cada entrada declara o mesmo `minRole` do guard
  da rota, para não oferecer link que o perfil não pode abrir.

- `src/components/navigation/__tests__/navRoutes.test.ts` trava o par menu ↔ `App.tsx`: toda rota do menu
  precisa existir como `<Route>` em `App.tsx`, o `minRole` de uma tela exposta não pode ser mais permissivo
  que o guard da rota e nenhum caminho do menu pode destacar outro item.

### Fixed

- **`isItemActive` da sidebar comparava rotas por prefixo de texto.** Ao abrir `/alerts-timeline`, o item
  "Alertas" (`/alerts`) também ficava destacado. A comparação agora exige fronteira de segmento (`/alerts/...`),
  preservando o destaque de subrotas como `/cameras/frota`.

## [2026-11-25] - Acessibilidade das rotas críticas e correções de interação (fix)

### Fixed

- **Rotas críticas passam no axe** (`tests/e2e/a11y-axe-critical-routes.spec.ts`): as 5 rotas
  auditadas deixam de violar `critical`/`serious` — o shard quebrando por 15 falhas de axe fica verde.
- **Indicadores de página não ficam sob o botão de pânico**: o FAB sobe de `bottom-24` para
  `bottom-32`, fora da área de toque de 44px dos indicadores (`bottom-20`). No celular o último
  atalho abria a confirmação de emergência em vez da rota.
- **Dicas de severidade e de zona voltam a abrir nos cartões de alerta**: os dois gatilhos estavam
  sem `z-index` e eram cobertos pelo botão sobreposto do card (`z-10`), que recebia o ponteiro.
- **Histórico de busca reabre ao clicar no campo**: `Enter` fecha as sugestões sem tirar o foco, e
  `onFocus` não redispara num campo já focado; o clique passa a abrir explicitamente.
- **Elevação da conta de teste a `admin` passa a exigir opt-in** (`E2E_ALLOW_ADMIN_ROLE=1`,
  declarado no workflow com a service key). O hard-skip anterior só recusava URLs contendo "prod"
  e não cobria o projeto de produção real.

## [2026-11-22] - Tooling migrado para o projeto Supabase oficial (fix)

### Changed

- `scripts/inventario/gerar-banco.mjs`, SDK (`src/sdk/visao-api-client.ts`) e spec OpenAPI agora apontam
  para `pmzxbffnbenkmzpnbehb` — o host morto `fsisdfdwlbfeadwfqpir` (Lovable antigo) foi removido de todo
  o tooling (`supabase/config.toml`, `public/openapi.yaml`, `docs/api/openapi.yaml`, blackbox, k6).

- **Requisição explícita obrigatória nos load tests k6**: `tests/load/k6-load-test.js` exige
  `SUPABASE_URL` e `k6-camera-previews.js` exige `BASE_URL` + `ANON_KEY` — nenhum torna a produção
  padrão; sem a variável o k6 aborta. O `DRY_RUN` não é mais aceito dentro do k6
  (simulação só no runner Node `scripts/run-camera-load-test.mjs`).

- `agent/BACKEND_URL` passa a ser o domínio principal (`pmzxbffnbenkmzpnbehb.supabase.co`), porque
  `agent/src/sender.ts` monta a rota `${baseUrl}/functions/v1/...` — o domínio dedicado de functions
  não aceita esse prefixo.

## [2026-11-22] - Face models via CDN correta (fix)

### Changed

- `useFaceAPI` passa a carregar os modelos faciais de `getModelUrl()` (src/config/models_config.ts) em
  vez do hardcode `'/models'`, que retornava 404 (pasta local sem pesos). A URL configurada foi
  corrigida de `npm/face-api.js` (pacote sem `weights/`) para o diretório de pesos do repositório
  fixado em `0.22.2` no jsdelivr (`/gh/justadudewhohacks/face-api.js@0.22.2/weights`), com o mesmo
  manifesto validado por HTTP 200. `index.html` agora libera `https://cdn.jsdelivr.net` em
  `connect-src` (fetch dos manifestos e shards), mantendo `script-src` inalterado.
- Doc alinhado: `public/models/README.md` lista os 3 modelos realmente carregados
  (tinyFaceDetector, faceLandmark68Net, faceRecognitionNet).

## [2026-11-21] - Gravacao de clips no servidor

### Added

- `useClipStorage` agora gravado: salva o clip no bucket privado `camera-clips` com path `{user_id}/{camera_id}/...` e registra em `video_clips` com status `completed`; exclusao individual/em lote remove os arquivos de storage antes de apagar a linha.
- `RecordingsPage`: as 12 URLs da pagina visivel sao re-assinadas via createSignedUrl (chave estavel anti-loop) e o player re-assina o clip ao atravessar paginas; a exclusao em lote age nos clips selecionados mesmo fora da pagina/filtro via `.in('id', ids)`.
- Testes: 14 casos em `clipStorageUrls.test.ts` + 2 de componente em `RecordingsPage.clips.test.tsx`.

## [2026-11-21] - Bitrate adaptativo no player de vídeo

### Added

- `useStreamStats`: adaptação de qualidade por `autoLevelCapping` quando o buffer fica baixo por amostras consecutivas (não fixa nível manual nem descarta buffer); recupera para auto após buffer estável (incluindo teto 0), sem oscilar entre tetos quando `currentLevel` é a variante mínima.

## [2026-11-14] - Estabilização de renderização

### Fixed

- `useFrameBuffer`: snapshot estável por câmera para o `useSyncExternalStore` — elimina o loop de render (React error #185) em /cameras

## [API-1.0.0] - 2026-07-17 — API REST Pública v1 (Ondas 43-52)

### Added

- API REST v1 estável com 13 endpoints (health, status, cameras CRUD read + arm/disarm, events + summary, alerts + acknowledge, panic, signed clip URLs)
- Filtros declarativos com whitelist anti-injeção (`?filter=campo:valor,campo:valor`)
- SDK TypeScript autogerado via `scripts/generate-api-sdk.mjs` (openapi-typescript 7)
- Utilitário HMAC-SHA256 timing-safe para webhooks v2 (`_shared/webhookHmac.ts`)
- Tabela `api_usage_logs` com RLS user-or-admin e retenção 90d (integrada ao cron `visao-daily-retention`)
- Dashboard admin `/admin/api-usage` (top endpoints, p95, error rate, volume/dia)
- Edge function `settings-backup` (export/import de config com whitelist estrita, RPC transacional `import_settings_backup`)
- Página pública `/precos` com JSON-LD Product e 3 tiers (Free/Pro/Enterprise)
- `POSTING_RULES.md` normatizando issues/PRs/branches/deprecação
- Release notes completas em `docs/api/RELEASE_NOTES_v1.0.0.md`

### Security

- IP hasheado (SHA-256 + salt) em telemetria — sem PII
- TTL máx. 7 dias em signed URLs (LGPD + custo storage)
- Rate-limit sensível (20 req/min) em `/v1/panic` e `/v1/trigger-alert`; padrão 60 req/min
- Contrato `/v1/*` congelado — mudanças breaking exigem `/v2/*` com header `Sunset`
- Whitelist estrita de campos filtráveis/ordenáveis (SQL-injection prevention)

## [2026-01-16] - Auditoria de Código

### Fixed

- Removido `console.error` de `AnalyticsComparison.tsx`
- Removido `console.error` de `FaceBlacklistManager.tsx`
- Removido `console.error` de `RealTimeStats.tsx`
- Removido `console.error` de `AuthCallback.tsx`
- Removido `console.warn` de `env.ts`

### Verified

- 0 console statements em produção (exceto DEV mode)
- 0 any types em produção
- 100% documentação presente
- Todos workflows configurados

Todas as mudanças notáveis neste projeto serão documentadas aqui.

## [3.0.0] - 2026-01-12

### Adicionado (V19-V33)

#### Componentes UI (130+)

- **Cards**: Card, StatsCard, DataCard, UserCard, ProductCard, FeatureCard, PricingCard, TestimonialCard
- **Typography**: Heading, Text
- **Forms**: FormField, TextInput, TextArea, PasswordInput, TagsInput, Autocomplete, DateInput, PhoneInput, CPFInput, CurrencyInput, MaskedInput
- **Feedback**: Alert, Toast, Skeleton, LoadingOverlay, EmptyState, ErrorState, EmptyList
- **Navigation**: Tabs, Accordion, Breadcrumb, Pagination, Stepper, TabBar, BottomNav, NavLink
- **Overlays**: Modal, Drawer, Tooltip, Dropdown, ConfirmDialog, CommandMenu
- **Media**: Avatar, AvatarGroup, ImageGallery, FileSize
- **Progress**: ProgressBar, ProgressSteps, Rating, Slider, Countdown
- **Layout**: Grid, SplitView, CenterBox, AspectRatio, PageHeader, Header, Footer, Sidebar, ActionBar
- **Data Display**: Timeline, Divider, LabelValue, Chip, Badge, StatusDot, ColorIndicator, DotIndicator
- **Social**: MessageBubble, Comment, ActivityItem, NotificationItem
- **Utility**: SearchBar, ScrollToTop, CopyButton, KeyboardShortcut, TruncateText, Highlight, CollapseText, PriceTag
- **Vigilância**: CameraCard, AlertEvent, DetectionBox, RecordingBadge, LiveStatus, VideoControls, ZoneMap

#### Hooks (35+)

- useForm, useFetch, useDebounce, useThrottle, useLocalStorage
- useToggle, useDisclosure, useToast, useMediaQuery, useKeyPress
- useWindowSize, useScrollPosition, useEventListener, useInterval
- useTimeout, usePrevious, useOnlineStatus, useAsync, useClipboard
- useCountdown, useHover, useFocus, useClickAway, useLockBodyScroll
- useScript, useTitle, useIntersectionObserver, useMediaDevices

#### Utilitários (45+)

- **Formatting**: formatCurrency, formatPhone, formatDocument, formatFileSize
- **Masks**: maskCPF, maskCNPJ, maskPhone, maskCEP, maskDate, maskCreditCard
- **Strings**: capitalize, truncate, slugify, pluralize
- **Numbers**: clamp, round, percentage, formatNumber
- **Arrays**: unique, groupBy, chunk, sortBy
- **Objects**: pick, omit, deepClone, deepMerge
- **Storage**: localStorage, sessionStorage utilities
- **Browser**: isMobile, isIOS, copyToClipboard
- **Random**: randomInt, randomColor, shuffle

### Estatísticas

- 718 commits
- 1639 arquivos TypeScript
- 1212 arquivos TSX
- 1330 testes

## [2.0.0] - 2026-01-11

### Adicionado

- Limpeza de console.log/error/warn (36 arquivos)
- Correção de any → unknown (3 arquivos)
- Workflows corrigidos (CI, lint, test)
- Documentação inicial

## [1.0.0] - 2026-01-10

### Inicial

- Setup inicial do projeto VIS-O
- Estrutura base de componentes
- Configuração de build e testes

## [2026-11-27] - E2E espera o conteudo estabilizar antes de medir overlap (fix)

### Fixed

- **`/analytics @ scroll=bottom` reprovava por medicao instavel.** O spec `mobile-nav-scroll-positions`
  desistia depois de 3 rodadas de convergencia; a pagina monta KPIs e graficos em blocos e reflui a grade
  mais vezes que isso, entao o teste media com ~800px de conteudo ainda abaixo (scrollTop 1614 de 2401) e
  acusava overlap de conteudo em fluxo que o usuario revela rolando. Agora sao ate 10 rodadas exigindo
  `scrollTop` **e** `scrollHeight` estaveis em duas leituras seguidas, e quando nao converge o teste falha
  dizendo que a medicao seria instavel, em vez de reportar uma sobreposicao que nao existe.
