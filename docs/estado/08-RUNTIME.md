# Dimensão RUNTIME — produção observada

> **Método:** consultas de leitura ao banco de produção via MCP, executadas em 2026-08-16.
> Nenhuma escrita, nenhum DDL, nenhum deploy. Cada achado abaixo foi reproduzido por mim
> diretamente, não herdado de subagente nem de documento.
>
> **Limite declarado:** não há token de gestão Supabase nesta sessão, portanto **logs de Edge
> Functions e lista de funções deployadas são `NAO_VERIFICADO`**. Também não há `node_modules`,
> portanto nenhum teste ou build foi executado.

---

## Veredito da dimensão

O que está ligado, está ligado de verdade: 69 cron jobs ativos, 18.177 execuções bem-sucedidas
em 24h. Mas o runtime revela três coisas que o código sozinho não mostraria — uma rotina que
falha 100% das vezes há duas semanas, um caminho de fallback permanentemente quebrado, e 108
tabelas que nunca receberam um registro.

---

> **Gates de banco, medidos em produção (run `46198906977`).** Duas consultas que costumam
> acusar dívida voltaram **vazias**: tabelas com RLS ligada e **nenhuma** policy → `0` linhas;
> funções `SECURITY DEFINER` **sem** `search_path` fixo → `0` linhas. A postura de segurança do
> schema está limpa pelos dois critérios.

## R1 — `evaluate_maintenance_alerts()` falha em 100% das execuções há 14 dias

**Classificação: ✅ RESOLVIDO EM PRODUÇÃO** (DDL aplicado e verificado ao vivo em 2026-11-28)

> **Veredito de produção — 2026-11-28, run `46195539322` (verificação).** A RPC
> `evaluate_maintenance_alerts` invocada com `service_role` respondeu **HTTP 200** e
> retornou as rotinas com `reason: "saudável"` — a ambiguidade de `severity` acabou.
> A aplicação do DDL foi feita pela run `46194344848` (`CREATE FUNCTION: HTTP 200`,
> `COMMENT ON FUNCTION: HTTP 200`), e reexecutada em `46195761817` com `aplicar=sim`
> para provar idempotência (mesmos 200, verificação 200 depois).
>
> Caminho usado: `mcp_exec(text, max_rows)` — `SECURITY DEFINER`, `GRANT` só a
> `service_role` (`supabase/migrations/20261127113000_restore_mcp_exec_functions.sql`).
> O workflow `verifica-r1-producao.yml` posta o corpo da migration via PostgREST, um
> statement por chamada. **Não foi preciso a senha do banco** nem `supabase db push`
> — vale para qualquer `CREATE OR REPLACE FUNCTION` avulso, não para migrations
> inteiras multi-statement.
>
> Achado do caminho: o mascaramento de logs do GitHub reescreve
> `Authorization: Bearer $KEY` **dentro do script renderizado** e quebra o bash.
> Por isso os steps usam Python puro (`python3 - <<'PYEOF'`), sem shell.

| Evidência               | Valor                                                                            |
| ----------------------- | -------------------------------------------------------------------------------- |
| Job                     | `evaluate-maintenance-alerts` (jobid 52), schedule `23 * * * *`, `active = true` |
| Falhas acumuladas       | **338**                                                                          |
| Sucessos acumulados     | 45                                                                               |
| Primeira falha          | **2026-08-02 15:23 UTC**                                                         |
| Última falha            | 2026-08-16 16:23 UTC (mais recente no momento da auditoria)                      |
| Taxa nos últimos 7 dias | **168 falhas / 168 execuções = 100%**                                            |

Erro retornado pelo Postgres, textual:

```
ERROR:  column reference "severity" is ambiguous
DETAIL:  It could refer to either a PL/pgSQL variable or a table column.
QUERY:  EXISTS (
      SELECT 1 FROM public.maintenance_alert_events e
      WHERE e.routine = 'partition_backlog_trend' AND e.severity = severity
        AND e.created_at > now() - make_interval(hours => cooldown_hours)
    )
CONTEXT:  PL/pgSQL function evaluate_maintenance_alerts() line 226 at IF
```

**Objeto de banco:** `public.evaluate_maintenance_alerts()`, linha 226 do corpo da função.
A variável PL/pgSQL `severity` colide com a coluna `maintenance_alert_events.severity`; falta
qualificar ou renomear.

**Por que ninguém percebeu:** é exatamente o padrão de falha silenciosa — a rotina que _avisa_
sobre problemas de manutenção é a que está quebrada. Ela falha antes de emitir qualquer alerta,
então a ausência de alertas é lida como "está tudo bem". `maintenance_alert_events` continua
recebendo 1.310 linhas de outras rotinas, o que mascara o buraco.

**Correção é de uma linha** (qualificar `severity` com o alias da variável ou renomear a variável)
— mas **toca produção, é decisão do dono**.

---

## R2 — Fallback de resolução de URL de câmera permanentemente quebrado

**Classificação: ✅ RESOLVIDO E VERIFICADO NO BANCO** (o fallback v1 voltou a resolver)

> **Verificado contra o banco de produção — 2026-11-28, run `46199503040`.** A consulta ao
> catálogo devolve `get_camera_stream_url(_camera_id uuid, _key text)` — **existe uma sobrecarga
> com exatamente os nomes que o código passou a usar**. E
> `supabase/functions/resolve-camera-url/index.ts:118-121` já chama
> `rpc('get_camera_stream_url', { _camera_id, _key })`, com o comentário explicando que `p_*` era
> reportado como inexistente (PGRST202). O código corrigiu e o banco confirma.
>
> O risco descrito abaixo era real enquanto o código mandava `p_camera_id`; hoje não é mais.

`public.edge_function_error_audit` é a **maior tabela de negócio do banco (49 MB, 90.462 linhas)**
e — verificado — **100% dessas linhas são do mesmo erro, da mesma função**:

| Campo           | Valor                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------- |
| `function_name` | `resolve-camera-url` (única)                                                                       |
| `error_code`    | `rpc_failed` (único)                                                                               |
| `message`       | `Could not find the function public.get_camera_stream_url(p_camera_id, p_key) in the schema cache` |
| Ocorrências     | **90.462**                                                                                         |
| Janela          | 2026-07-23 18:44 → 2026-07-31 15:16 UTC                                                            |

**Causa-raiz, reproduzida:** incompatibilidade de **nome de parâmetro** entre código e banco.

- Código: `supabase/functions/resolve-camera-url/index.ts:118-121` chama
  `rpc('get_camera_stream_url', { p_camera_id, p_key })`
- Banco: a função existe com assinatura **`get_camera_stream_url(_camera_id uuid, _key text)`**

PostgREST resolve RPC por nome de argumento; `p_camera_id` ≠ `_camera_id`, então a função é
reportada como inexistente. Não é falta de permissão nem de deploy — é o nome do parâmetro.

**Calibragem honesta — o que este achado NÃO é.** A leitura apressada seria "o streaming de
câmeras está quebrado". Não está. Lendo `index.ts:107-138`, o v2 é tentado **primeiro**:

```
109  if (KEK_V1 && KEK_V1.length >= 16) {
110    const v2 = await admin.rpc('get_camera_stream_url_v2', { p_camera_id, p_kek: KEK_V1 })
...
117  if (!url) {
118    const v1 = await admin.rpc('get_camera_stream_url', { p_camera_id, p_key: VAULT_KEY })
```

E `get_camera_stream_url_v2(p_camera_id uuid, p_kek text)` **existe no banco com nomes
compatíveis**. Os 90k erros cessaram em 31/07 — data da migração Lovable→Supabase, quando o v2
passou a resolver.

**O risco remanescente é real, porém latente:** se `KEK_V1` estiver ausente/curta ou o v2 falhar,
o fluxo cai no v1 — que **retorna HTTP 500 sempre**. O sistema hoje não tem fallback; tem um
caminho único com a aparência de dois. As 90.462 linhas provam que esse caminho já foi exercido
em massa.

---

## R3 — Migrations: o ambiente não é reconstruível a partir do repositório

**Classificação: 🟦 SUGERIDO_OU_INICIADO** (o pipeline existe como arquivos, não como processo)

> **Reconfirmado contra o banco de producao — 2026-12-31** (`node scripts/mapa-migrations.mjs`, Management API
> `/v1/projects/pmzxbffnbenkmzpnbehb/database/query`, objeto a objeto). A medicao de 2026-12-26 (54 de 472) foi
> refeita: hoje sao **62 versoes registradas em 485 arquivos**, e o mapa por arquivo esta em
> [17-MAPA-MIGRATIONS.md](17-MAPA-MIGRATIONS.md).
>
> **O que importa para nao repetir objeto:** o replay dos 485 arquivos, em ordem e num Postgres 17 descartavel
> (`PG_SCRATCH_URL=... node scripts/check-migrations-from-scratch.mjs`), aplica **482 sem nenhum erro do
> repositorio** e produz 207 tabelas e 455 policies. As 3 restantes so param por `pg_cron`/`pg_net`, que existem
> so no Supabase Cloud. Ou seja: o historico do repositorio **reconstroi** o schema; o que falta e o **registro**
> das versoes, nao o SQL.
>
> **O que NAO pode ser assumido como aplicado:** 13 tabelas nao existem em producao, e todas nascem de arquivos
> que ainda nao entraram la. Aplicar e DDL em producao — decisao do dono, uma a uma, nunca por `db push`:

| Arquivo                                               | Tabelas que faltam em producao                     | Situacao do arquivo |
| ----------------------------------------------------- | -------------------------------------------------- | ------------------- |
| `20251219013705_consolidated_all_gaps.sql`            | `continuous_analysis_configs`, `analysis_sessions` | parcial             |
| `20251219013706_notification_config.sql`              | `notification_history`, `notification_templates`   | parcial             |
| `20251219165757_streaming_support.sql`                | `stream_stats`, `camera_snapshots`                 | parcial             |
| `20251219165811_continuous_analysis.sql`              | `rule_violations`                                  | parcial             |
| `20251219174956_clips.sql`                            | `recording_sessions`                               | parcial             |
| `20251220120000_ppe_heatmap_tables.sql`               | `heatmap_data`                                     | parcial             |
| `20261218100000_kpi_goals_metas_de_produtividade.sql` | `kpi_goals`                                        | ausente             |
| `20261226180000_rate_limit_persistente.sql`           | `rate_limit_hits`                                  | ausente             |
| `20261229172000_limpar_dados_arquiva.sql`             | — (funcao de arquivamento)                         | aplicada 2026-12-31 |
| `20261230180000_e116_trilha_de_auditoria_arquiva.sql` | `audit_logs_arquivo`                               | aplicada 2026-12-31 |
| `20261230190000_e391_guarda_de_30_dias_e_custo.sql`   | — (guarda de 30 dias)                              | ausente             |

> `20261229172000`, `20261230180000` e `20261230200000` foram aplicadas em 2026-12-31, com o ok do dono.
> `20261230190000` segue **parada por decisao do dono** (E391), nao por falta de codigo. `rate_limit_hits` e
> `kpi_goals` precisam de autorizacao antes de qualquer aplicacao.
>
> **O que da para fazer sem DDL:** 272 arquivos estao `substituido` — todos os objetos existem e so a versao nao
> esta registrada. Registrar (`supabase migration repair --status applied <versao>`) e escrita na tabela de
> historico de producao: espera a marca do dono, com a lista de versoes no corpo da entrega.

| Medida                                            | Valor (2026-12-31)                                        |
| ------------------------------------------------- | --------------------------------------------------------- |
| Migrations versionadas em `supabase/migrations/`  | **485 arquivos**                                          |
| Linhas em `supabase_migrations.schema_migrations` | **62**                                                    |
| Replay do zero (Postgres 17 descartavel)          | 482 de 485, zero erro do repo — 207 tabelas, 455 policies |

Classificacao por arquivo (`scripts/mapa-migrations.mjs`):

| Arquivos | Situacao      | Leitura                                                             |
| -------- | ------------- | ------------------------------------------------------------------- |
| 32       | `aplicado`    | Todos os objetos existem e a versao esta em `schema_migrations`.    |
| 272      | `substituido` | Todos os objetos existem, a versao nao esta registrada.             |
| 39       | `parcial`     | Parte dos objetos existe.                                           |
| 23       | `ausente`     | Nenhum objeto do arquivo existe no banco.                           |
| 119      | `so-ddl`      | O arquivo nao cria tabela/funcao/policy; vale o registro da versao. |

As três registradas, todas do mesmo dia:

```
20260731000000  initial_audit_snapshot
20260731180000  fix_cron_jobs_endpoint_migration
20260731200000  comprehensive_fixes_lgpd_fk_cron_selftests
```

O schema vivo tem **185 tabelas, 427 funções, 121 triggers e 412 policies** (medido em 2026-12-31; era 169/386/113/406 em 2026-12-26). Esse schema **não foi
construído executando os 485 arquivos** — ele chegou por outro caminho (snapshot/restore durante
a migração Lovable→Supabase, commit `e9bc5c4`).

**Consequência prática:** um `supabase db reset` a partir do repositório não reproduz produção byte a byte —
o replay aplica 482 de 485 sem erro, mas o banco viveu fora do histórico (185 tabelas contra 207 do replay), e a
comparação objeto a objeto segue sendo a única prova.
Divergências entre arquivo e banco (como a assinatura de `get_camera_stream_url` no achado R2)
passam despercebidas justamente por isso.

---

## R7 — Publicação de edge function parada (medido em 2027-01-01, E114)

Medição nova feita por `copilot/visao-v2` em 2027-01-01 20:10 UTC, sem alterar nada em produção.

| O que se mediu                          | Como                                                                                                               | Resultado                                                                                                                                    |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Edges no repositório × edges publicadas | API de conteúdo do GitHub (`supabase/functions/*`, `ref=main`) × `GET /v1/projects/pmzxbffnbenkmzpnbehb/functions` | 89 × 89 (sem `_shared`); nenhuma faltando, nenhuma sobrando                                                                                  |
| Funções atrasadas                       | `updated_at` de cada função × commits da `main` desde a última publicação (29/12 14:46 UTC)                        | **22 atrasadas**, todas publicadas em 29/12 08:39 ou 11:01 e alteradas depois por commits de 30/12 e 01/01                                   |
| Funções publicadas depois da #1020      | mesma API                                                                                                          | nenhuma: a última é `send-alert-notification` v16 e `process-frame` v10, ambas de 29/12 14:46                                                |
| Registro de migrations em produção      | `GET` na Management API (somente leitura), `supabase_migrations.schema_migrations`                                 | **66 registradas**; 432 dos 498 arquivos de `supabase/migrations` não têm registro — o mesmo motivo da R3                                    |
| Endereço oficial                        | `curl` sem cookies                                                                                                 | `https://visao-v2-kappa.vercel.app` → HTTP 200, `server: Vercel`, sem login; `/version.json` com `buildId af258d1d6ccb` (19:34 UTC de 01/01) |
| Endereço alternativo                    | `curl` sem cookies                                                                                                 | `visao-v2-promo-brindes-2027.vercel.app` → 302 para `vercel.com/sso-api` (não é o oficial)                                                   |

Os 22 atrasados são: `analyze-image`, `analyze-license-plate`, `camera-credentials-vault`, `camera-io-control`, `compare-faces`,
`detect-behavior`, `detect-faces`, `frame-producer`, `generate-face-encoding`, `health`, `insightface-migrate-batch`,
`onvif-event-puller`, `ptz-backends-test`, `ptz-onvif-discover`, `ptz-presets-import`, `public-api`, `rtsp-revalidate-scheduler`,
`send-telegram`, `stream-health-probe`, `timelapse-capture`, `timelapse-render`, `webhook-retry`. A lista vem de quem alterou
cada edge depois da última publicação (incluindo `_shared`); **não** foi rodado o `funcoes_no_ar.py` (o WSL está fora nesta
sessão) — a data de publicação sozinha não prova conteúdo igual, por isso o número é a contagem pela data, a mesma
metodologia da R7 anterior (22 atrasadas).

**Por que nada foi publicado:** (1) o workflow `deploy-edges.yml` (main, lido agora) recusa publicar com migration pendente:
o passo _Recusar quando houver migration pendente_ roda `supabase db diff --linked` e, com 432 migrations sem registro, o
resultado é drift; a correção do token entrou na #1020 (`de93666395`, 31/12 15:23 UTC); (2) o ambiente `production` tem
`Required reviewers` com o usuário `adm01-debug`; o run `53073173285` (head `dbdbb2ee`, 01/01 02:03 UTC, contém a #1020)
está `pending` aguardando esse aprovador. Os 4 runs anteriores foram cancelados (`53022999405`, `52964139522`,
`52940578399`, `52935282262`); o run `52799183271` (head `ee55217257`, 30/12 17:09 UTC) está `waiting` com o mesmo
aprovador.

**O que a #841 ainda acrescenta:** foi conferida e está **superada** — ela publica as edges alteradas na main e impede a
recaída (E027), mas o `deploy-edges.yml` dela é em outro arquivo (`deploy-functions.yml`) e o ramo está divergido da main
(181 commits atrás, conflito). Não fechar nem juntar sem decisão do coordenador.

**Pedido ao dono (itens 12 da ordem E114):** a) resolver o registro das migrations (#967/E128) se a trava ainda recusar;
b) descartar o run antigo (não contém a #1020); c) aprovar um run novo a partir da main atual que cubra **todas** as
atrasadas; d) decidir se o ambiente `production` continua exigindo aprovador — com ele, cada publicação espera uma pessoa;
sem ele, a main vai direto ao ar.

---

## R8 — Limite de uso de IA: 2FA existe, o limite é por instância (não por usuário)

**Classificação: 🟨 PARCIAL** (2FA pronto; o limite persistente nunca entrou em produção)

Medido em 31/12/2026.

| Parte do E115                           | Estado real          | Onde                                                                                                                                                                                                                              |
| --------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2FA obrigatório para `admin`            | **pronto e ativo**   | `src/components/ProtectedRoute.tsx:33-37` exige `aal2` quando `minRole==='admin'`; `src/lib/auth/mfaAdmin.ts`, `src/hooks/useMfaLevel.ts`, `SecurityMFAPanel.tsx`                                                                 |
| Limite de uso ligado nas edges de IA    | **ligado no código** | `analyze-image`, `detect-faces`, `compare-faces`, `detect-behavior`, `analyze-license-plate`, `generate-face-encoding`, `send-telegram` chamam `checkRateLimitPersistente` (`supabase/functions/_shared/rateLimiter.ts`)          |
| Limite **por usuário** valer de verdade | **não vale**         | `consume_rate_limit` **não existe** em produção (`to_regclass('public.rate_limit_hits')` = null). Toda chamada cai para o contador em memória, que zera a cada instância nova do Deno — o limite é por instância, não por pessoa. |

**O que ficou visível (feito aqui, sem DDL):**

- `estadoDoLimitePersistente()` devolve `{ modo, desde, quedas }` da instância.
- Toda resposta das 7 edges de IA leva `x-ratelimit-modo: banco|memoria` (e `x-ratelimit-modo-desde` quando em
  memória).
- `health` devolve `rate_limit_persistente` no JSON — monitoramento externo enxerga a queda sem ler log.

**O que falta e é clique do dono:** `rate_limit_hits` + `consume_rate_limit` (DDL). Só depois disso
`x-ratelimit-modo` passa a dizer `banco`. Até lá, o limite de 10/min da IA é por instância.

## R6 — Agendador do banco: instabilidade HISTÓRICA, hoje estável

**Classificação: ✅ ESTÁVEL AGORA — instabilidade medida e encerrada**

Primeiro medi "56 de 70 jobs já falharam por `job startup timeout`" e quase reportei como incidente
aberto. **Estava errado:** isso é o acumulado de cinco dias, não o estado atual. O corte por dia mostra:

| Dia        | Runs   | Falhas    |
| ---------- | ------ | --------- |
| 2026-11-25 | 4.307  | **3.390** |
| 2026-11-26 | 18.201 | 716       |
| 2026-11-27 | 18.201 | **2.897** |
| 2026-11-28 | 18.201 | **22**    |
| 2026-11-29 | 480    | **0**     |

**Hoje: 480 runs, zero falhas.** O minuto corrente medido deu `total=12 falhas=0`. Não há limite de
conexão estourado (30 conexões de 60, `superuser_reserved=3`, zero `idle in transaction`).

A causa dos dois picos é a mesma do R4: **o projeto Supabase caiu / ficou pausado** nos dias 25 e 27.
Com o banco fora, o worker do `pg_cron` não inicia o job e grava `job startup timeout` — que não é
erro de SQL nem de função. Quando o banco voltou, os crons voltaram sozinhos.

**Única quebra corrente:** `evaluate-maintenance-alerts`, 3 falhas com a última em
`2026-11-28 21:23` — **antes** da reaplicação do R1 (que rodou `succeeded` às 22:23 e 23:23, run
`46204471658`). Ou seja: o R1 fechou a última quebra real do agendador.

**Ação necessária:** nenhuma de código. O que resta é evitar a queda do banco (upgrade de compute),
que é decisão de custo, não de engenharia.

**Lição registrada:** `cron.job_run_details` acumula e nunca expira sozinho. Qualquer leitura de saúde
de cron **precisa** de corte temporal (`start_time > now() - interval 'X'`); sem corte, o histórico de
uma queda antiga parece incidente atual. Rodei essa leitura e me enganei por um turno.

---

## R4.1 — Particionamento: infraestrutura inteira existe, feature inteira inexiste

**Classificação: ⬜ NUNCA FUNCIONOU** (medido em 2026-11-28, run `46202967354`)

Não é particionamento quebrado. É particionamento que **nunca começou**.

| Medido                                                     | Resultado                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------- |
| `plate_detections` → `relkind` / `relispartition`          | `r` / **`false`** (heap comum)                                      |
| `recognition_logs` → `relkind` / `relispartition`          | `r` / **`false`** (heap comum)                                      |
| `pg_class WHERE relkind = 'p'` (tabelas particionadas)     | **`0`**                                                             |
| `ensure_future_partitions` → últimas 5 runs (`ok/ensured`) | **`true/0, true/0, true/0, true/0, true/0`**                        |
| Tabelas no padrão `_mAAAA_MM`                              | **18**, todas `relkind='r'`, `herda_de=0`, **0 linhas**, 48 KB cada |

**A cadeia inteira está montada e não faz nada:**

- `ensure_future_partitions()` e `drain_default_partitions()` existem, têm trava de advisory lock,
  escrevem em `partition_maintenance_runs` — e devolvem `ensured = 0` em toda execução.
- `get_partition_coverage()` filtra `p.relkind = 'p'`, que **nunca casa com nada**. A tela de
  cobertura de partições mostra vazio por construção, não por falta de dados.
- Os crons `ensure-future-partitions-daily`, `drain-default-partitions-daily` e
  `partition-backlog-sampler` estão `active = true` e reportam **sucesso**.

**As 18 "partições" são artefato de simulação, não de banco.**
`scripts/simulate-wave15-scenarios.mjs:1-26` declara um `Set` de nomes `existing` **hardcoded**
(`recognition_logs_m2026_05` … `plate_detections_m2027_01`) para simular horizonte de partição.
Esses nomes existem como tabelas reais — vazias, sem `pg_inherits`, sem herança, com policies
próprias (18 policies para 18 tabelas). Nenhuma linha jamais foi escrita nelas por roteamento.

**Consequência de negócio:** `plate_detections` e `recognition_logs` crescem como heap único. Não
há poda por mês, não há retenção por partição, e a drenagem do default nunca tem o que drenar. Se
algum dia chegarem a milhões de linhas, o custo já estará pago em forma de tabela única e pesada.

**O que NÃO vou fazer sem você decidir:** dropar as 18 tabelas e reconverter os parents em
particionados exige reescrita de tabela com `ACCESS EXCLUSIVE` em produção — para tabelas que hoje
estão vazias, o custo é mínimo, mas é DDL destrutivo. Fica medido e documentado até sua palavra.

---

## R4 — 108 de 169 tabelas nunca receberam um registro (64%)

**Classificação: 🟦 SUGERIDO_OU_INICIADO** para as features correspondentes

> **Medido no banco de produção — 2026-11-28, run `46199689026`.** `pg_stat_user_tables` dá
> **178 tabelas com `n_live_tup = 0`, de 222** (80%). O número da auditoria original (108 de 169)
> piorou: o schema cresceu e a proporção de tabelas dormentes subiu de 64% para 80%. E
> `pg_class WHERE relkind = 'p'` devolve **`0`** tabelas particionadas — confirma a correção do
> R5 abaixo: as "partições" são heaps órfãos.

Tabela vazia com migration própria, RLS e índices é a prova mais barata de feature dormente.
Amostra do que está a zero (lista completa em `_FATOS_RUNTIME.md`):

| Domínio                | Tabelas vazias                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------- |
| Reconhecimento facial  | `face_embeddings`, `face_recognition_configs`, `detection_reviews`                                   |
| NVR / gravação         | `nvrs`, `nvr_recording_downloads`, `stream_recordings`, `recording_configs`, `video_clips`           |
| PTZ / patrulha         | `camera_presets`, `camera_ptz_config`, `camera_patrols`, `camera_patrol_stops`, `ptz_preflight_runs` |
| Dispositivos / agentes | `local_agents`, `device_registrations`, `device_remote_commands`, `agent_relay_tasks`                |
| Notificação            | `notification_dispatches`, `notification_recipients`, `monitoring_center_dispatches`                 |
| ONVIF                  | `onvif_event_subscriptions`, `onvif_event_deliveries`                                                |
| Timelapse / heatmap    | `timelapse_configs`, `timelapse_snapshots`, `timelapse_videos`, `heatmap_snapshots`                  |
| Automação              | `rule_executions`, `alarm_schemes`, `arm_disarm_states`                                              |
| Storage tiering        | `storage_tiering_runs`, `glacier_stuck_alerts`, `media_assets`                                       |

Vários desses domínios **têm cron job ativo rodando com sucesso** — o job executa, não encontra
nada para processar, e registra sucesso. Sucesso de cron não é prova de feature viva.

> **Confirmado na lista real de crones (run `46199689026`).** `cron.job WHERE active` devolve, entre
> outros, `deliverability-alerts-hourly`, `glacier-stuck-monitor-15min`, `heal-local-agents`,
> `onvif-event-puller-minutely` e `drain-default-partitions-daily` — **todos apontando para domínios
> cujas tabelas estão a zero**. São alarmes que vigiam o vazio: nunca vão disparar porque nunca há
> nada para eles encontrarem.

---

## R5 — O que está bom (não distorcer o quadro)

Medido, não suposto:

- **RLS em 169 de 169 tabelas** (100%), com 406 policies. Não há tabela exposta sem política.
- **Saúde do cron: 18.177 sucessos contra 24 falhas em 24h (0,13%)** — e as 24 falhas são todas
  do mesmo job (R1), não ruído distribuído.
- **Observabilidade real e em uso:** `db_health_snapshots` (4.305 linhas, a cada 10 min),
  `cron_watchdog_runs` (376), `cron_watchdog_escalations` (7.184), `agent_healing_runs` (3.009).
  O sistema se automonitora de fato — o watchdog existe, roda e grava.
- **Rotinas de retenção/purga funcionando:** as tabelas `*_purge_runs` têm linhas consistentes,
  indicando que a limpeza de dados acontece de verdade.
- ~~**Particionamento implantado** para `plate_detections` e `recognition_logs`, com partições
  futuras já criadas até 2027-01 pelo job `ensure-future-partitions-daily`.~~

> ### ⚠️ CORREÇÃO — item acima estava ERRADO
>
> **O que eu afirmei:** que o particionamento estava implantado, e listei isso como ponto positivo.
>
> **O que é verdade:** **não existe nenhuma tabela particionada neste banco.** Verifiquei em
> `pg_class` após a dimensão DADOS levantar a contradição:
>
> ```
> plate_detections           relkind = 'r'
> recognition_logs           relkind = 'r'
> plate_detections_m2026_08  relkind = 'r'
> recognition_logs_m2026_08  relkind = 'r'
> ```
>
> `relkind = 'r'` é heap comum; tabela particionada seria `'p'` e partição anexada apareceria em
> `pg_inherits`. As 22 "partições" são **tabelas órfãs, desanexadas e vazias**, carregando índices
> e policies que não servem a nada.
>
> **Por que eu errei:** inferi particionamento a partir do _padrão de nomes_ (`_m2026_08`) e da
> existência do cron `ensure-future-partitions-daily`, sem consultar `relkind`. Nome de tabela e
> job agendado não são prova de estrutura — exatamente o erro que esta auditoria existe para achar.
> Inferência plausível não é evidência.
>
> **Consequência:** isto sai da lista de pontos fortes e entra como achado grave. Ver `04-DADOS.md`.
> A contradição registrada no fim deste documento fica **resolvida por esta correção**.

---

## Contradição registrada — RESOLVIDA

`plate_detections` (100 linhas) e `recognition_logs` (250 linhas) reportavam dados na pai enquanto
suas 22 "partições" reportavam zero. **Resolvido:** nenhuma delas é particionada. São heaps comuns
(`relkind='r'`) convivendo com 22 tabelas órfãs vazias. Ver o bloco de correção em R5.

---

## R6 — Os dados que existem são de SEED, não de uso real

**Classificação: 🟦 SUGERIDO_OU_INICIADO** para as features de ALPR, comportamento e EPI

Achado que muda a leitura de todo o resto desta auditoria, verificado por mim após a dimensão
FRONTEND levantar suspeita de dado fabricado.

**Tabela vazia prova feature dormente — mas tabela com dados NÃO prova feature viva.**

`plate_detections` tem 100 linhas. Verificado em produção:

| Consulta                                   | Resultado                     |
| ------------------------------------------ | ----------------------------- |
| `count(DISTINCT camera_name)`              | **1** (só `'Estacionamento'`) |
| linhas com `camera_name = 'Upload Manual'` | **0**                         |
| linhas com `confidence = 0.92`             | **0**                         |

E `supabase/seed_intelligence.sql` popula exatamente `plate_detections`, com a câmera
`'Estacionamento'` apontando para `rtsp://demo/stream2` — um endereço de demonstração.

Os arquivos de seed populam, ao todo, estas tabelas "com dados":

| Arquivo                     | Tabelas populadas                                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `seed_intelligence.sql`     | `alerts`, `analysis_history`, `event_alerts`, `organizations`, `organization_members`, `panic_events`, `plate_detections`, `recognition_logs`, `registered_persons`, `registered_plates`               |
| `seed_gestao.sql`           | `collab_invitations`, `collab_memberships`, `collab_networks`, `evidence_exports`, `organizations`, `organization_members`, `site_plans`, `site_plan_placements`, `user_roles`, `zones`, `zone_events` |
| `seed_ppe.sql`              | `cameras`, `ppe_configs`, `ppe_violations`, `ppe_zones`                                                                                                                                                |
| `seed_behavior.sql`         | `behavior_analyses`                                                                                                                                                                                    |
| `seed-automation-rules.sql` | `rules`                                                                                                                                                                                                |
| `seed.sql`                  | `cameras`                                                                                                                                                                                              |

**São 25 das 61 tabelas "com dados" (41%) alcançadas por algum seed** _(número corrigido na
validação; publicado antes como 26 — ver `09-VALIDACAO.md`)_ — incluindo praticamente
todas as tabelas de _funcionalidade de negócio_: ALPR, reconhecimento facial, EPI, zonas, regras,
colaboração, câmeras.

**Implicação para o critério de "pronto".** O que resta como tráfego genuíno e autônomo são as
tabelas de _infraestrutura_: `edge_function_error_audit`, `cron_watchdog_*`, `db_health_snapshots`,
`agent_healing_runs`, `maintenance_alert_*`, `partition_backlog_samples`, `*_purge_runs`,
`camera_vault_audit`, `stream_restart_events`. Ou seja: **a máquina que se automonitora tem uso
real; o produto de videomonitoramento não tem uso comprovado por esta auditoria.**

Isso não afirma que o produto nunca funcionou — afirma que **não há evidência de uso real em
produção** nos dados atuais, e que os números da tabela de linhas não podem ser lidos como adoção.

---

## Correção registrada — achado do FRONTEND redimensionado

A dimensão FRONTEND reportou dois caminhos que fabricam dado e gravam no banco:
`components/LicensePlateRecognition.tsx:68-78` (placa aleatória, `confidence: 0.92`, toast
"Placa detectada") e `components/behavior/useBehaviorAnalysis.ts:126-128`
(`generateMockBehavior()` no `catch`).

**O código é real** — li e confirmei ambos, linha a linha. O `catch` da função de placas de fato
gera `generateMockPlate()`, persiste via `addDetection` e anuncia sucesso ao usuário sem nenhuma
marcação de que é simulação. **Continua sendo um achado grave** (🟨): basta a Edge Function
`analyze-license-plate` falhar para o operador ver uma placa inventada como detecção verdadeira.

**Mas o dimensionamento estava errado.** A leitura de que esse caminho teria contaminado as 100
linhas de `plate_detections` **não se sustenta**: zero linhas têm `camera_name = 'Upload Manual'`
e zero têm `confidence = 0.92` — a assinatura exata do código fabricador. Os 100 registros vieram
de `seed_intelligence.sql`.

**Resumo honesto:** o risco de fabricação é real e está armado no código; a contaminação de dados
não ocorreu. Registrado como risco latente, não como incidente consumado.

---

## Lacunas desta dimensão

- **`NAO_VERIFICADO`:** logs de execução das Edge Functions, lista de funções efetivamente
  deployadas, e variáveis de ambiente/segredos em produção (exigem token de gestão Supabase).
- **`NAO_VERIFICADO`:** conclusão real dos checks de CI no GitHub.
- Não foram executados build, lint, testes ou qualquer código do projeto.
- Consultas pesadas de agregação sobre `cron.job_run_details` (160 MB) atingiram
  `statement timeout`; os números de falha por job foram obtidos com recortes menores.
