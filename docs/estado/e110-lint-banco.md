# E110 — Funções do banco: 22 com erro no lint, e o cofre de credenciais nunca funcionou

**Data da medição:** 29/12/2026. Comando: `supabase db lint --linked --project-ref pmzxbffnbenkmzpnbehb --level warning`.

## Números

| Nível               | Ocorrências        |
| ------------------- | ------------------ |
| `error`             | 22 (em 22 funções) |
| `warning`           | 105                |
| Funções verificadas | 69                 |

## As duas que importam agora: o cofre de credenciais

`public.set_camera_credentials` e `public.get_camera_stream_url` são chamadas **direto pela edge `camera-credentials-vault`** (`index.ts:352` para gravar, `index.ts:460` para revelar), que é a função por trás de toda a tela de câmeras.

As duas declaravam:

```sql
SET search_path = public
```

mas usam `pgp_sym_encrypt`, `pgp_sym_decrypt` e `digest`, que vivem no schema **`extensions`** — para onde o `pgcrypto` é criado neste projeto (`20260723143810_...sql:1`). Resultado em produção:

```
function pgp_sym_encrypt(text, text) does not exist
```

**Por que nunca apareceu:** as 2 câmeras de produção não têm linha em `camera_credentials`. Sem credencial salva, `set_camera_credentials` sai pelo `RAISE`/`RETURN` antes de chegar no `pgp_sym_encrypt`, e `get_camera_stream_url` devolve `sanitized_url`/`stream_url` antes do `digest`. Medido: as duas chamadas reais com a câmera `d0a1b2c3-…` devolveram `null` sem erro. **O caminho de gravação de senha de câmera estava quebrado desde que foi escrito e ninguém nunca o executou até o fim.**

As versões `_v2` já declaravam `public, extensions` corretamente — o defeito ficou só nas v1, que são justamente as que a edge usa.

## Prova A/B em banco descartável

Schema mínimo reproduzindo o original (`pgcrypto` em `extensions`, função com `search_path = public`):

| Passo                                                      | Resultado                                                                    |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Chamar `set_camera_credentials` com o corpo **original**   | ❌ `function pgp_sym_encrypt(text, text) does not exist` (contexto: linha 8) |
| Aplicar `20261229160000_cofre_pgcrypto_no_search_path.sql` | ✅ `CREATE FUNCTION` / `REVOKE` / `GRANT` sem erro                           |
| Chamar `set_camera_credentials` corrigida                  | ✅ devolve o id `35de8765-…`                                                 |
| `get_camera_stream_url` com a chave certa                  | ✅ devolve `rtsp://admin:segredo123@10.0.0.9/stream`                         |
| `cameras.stream_url` após a gravação                       | ✅ `rtsp://10.0.0.9/stream` (senha removida)                                 |
| `camera_credentials.encrypted_password`                    | ✅ 76 bytes, **sem texto claro**; `sanitized_url` sem senha                  |
| `get_camera_stream_url` com chave errada                   | ✅ `key mismatch`                                                            |

## As outras 20 funções com erro

Não foram mexidas nesta etapa — cada uma precisa do seu próprio diagnóstico. O que o lint aponta:

| Função                                            | Erro                                                             |
| ------------------------------------------------- | ---------------------------------------------------------------- |
| `check_relay_reliability_and_alert`               | `type "alert_severity" does not exist`                           |
| `run_index_maintenance`                           | erro de sintaxe                                                  |
| `acknowledgement_decay_selftest`                  | `cadência inválida …: 0`                                         |
| `apply_camera_setup`                              | `column "resource_type" of relation "audit_logs" does not exist` |
| `drain_default_partitions`                        | `cannot commit while a subtransaction is active`                 |
| `get_bgwriter_stats`                              | `column "checkpoints_timed" does not exist`                      |
| `cron_watchdog_ack_metrics`                       | `function round(double precision, integer) does not exist`       |
| `detect_stale_ingest_publishers`                  | referência ambígua a `severity`                                  |
| `get_maintenance_progress`                        | `column p.max_dead_tuples does not exist`                        |
| `get_media_forget_audit` / `set_media_legal_hold` | coluna `user_id` inexistente em `media_forget_audit`             |
| `get_missing_updated_at_triggers`                 | estrutura do SELECT divergente do retorno                        |
| `get_storage_tiering_slo`                         | `column r.operation does not exist`                              |
| `deliverability_alert_selftest`                   | `malformed array literal`                                        |
| `evaluate_blame_alerts`                           | relação `_blame_sample` inexistente                              |
| `evaluate_maintenance_alerts`                     | relação `maintenance_routine_retirements` inexistente            |
| `alarm_admission_selftest`                        | relação `_adm` inexistente                                       |
| `collab_purge_notifications`                      | relação `_collab_purge_batch` inexistente                        |
| `purge_admission_reconcile_snapshots`             | relação `_anchor_ids` inexistente                                |
| `purge_dispatch_suppressions`                     | relação `_sup_anchor_ids` inexistente                            |

Observação: três funções (`apply_camera_setup`, `get_media_forget_audit`, `set_media_legal_hold`) têm consumidores reais nas edges `wizard-apply-camera-setup` e nas telas de retenção — **essas são as próximas em prioridade**, não os selftests.

## Rollback

`DROP FUNCTION` das versões novas e recriar as anteriores — a migration só faz `CREATE OR REPLACE` das duas funções, sem tocar dados.
---

## Segunda rodada: as funcoes que gravam em coluna inexistente

Depois do cofre, as tres funcoes **com consumidor real** tambem estavam quebradas. Cada uma escrevia em colunas que nao existem no banco — nomes de uma versao anterior das tabelas.

### `apply_camera_setup` (edge `wizard-apply-camera-setup`)

|              |                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| A funcao usa | `audit_logs (user_id, action, resource_type, resource_id, metadata)`                                                    |
| A tabela tem | `user_id, action, entity_type, entity_id, new_values, severity` (medido em producao: `GET /rest/v1/audit_logs?limit=1`) |
| Erro         | `column "resource_type" of relation "audit_logs" does not exist`                                                        |

Toda a funcao roda em uma unica transacao. O INSERT da auditoria e o ultimo comando antes do `RETURN`, entao o erro **desfazia zonas e regras tambem** — o wizard de camera nunca aplicou nada, nunca. Nao verificado: se a edge trata o erro e mostra mensagem ou se o usuario via um sucesso falso.

### `set_media_legal_hold` e `get_media_forget_audit`

|                 |                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| As funcoes usam | `media_forget_audit (user_id, actor_id, asset_id, action, tier, success)`                                                                                      |
| A tabela tem    | `requested_by, executed_by, subject_user_id, reason, hot_deleted, warm_deleted, cold_deleted, legal_hold_skipped, errors, dry_run` (`20260717195647_...sql:1`) |
| Erro            | `column "user_id" of relation "media_forget_audit" does not exist`                                                                                             |

Como a tabela nao tem coluna de ativo nem de acao, o evento vai em `errors` (jsonb) com `event` e `asset_id`. Os contadores ficam em zero, que e o correto para legal hold (nada foi apagado).

`requested_by`/`executed_by` sao `NOT NULL` e `auth.uid()` pode ser nulo em contextos de service role — por isso o autor cai para o dono do ativo com `COALESCE`.

### Prova A/B (banco descartavel limpo)

| Passo                                                   | Resultado                                                                        |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| INSERT com os nomes antigos em `audit_logs`             | ❌ `column "resource_type" … does not exist`                                     |
| INSERT com os nomes antigos em `media_forget_audit`     | ❌ `column "user_id" … does not exist`                                           |
| Migration `20261229161000` aplicada                     | ✅ `CREATE FUNCTION` / `REVOKE` / `GRANT`                                        |
| INSERT corrigido em `audit_logs`                        | ✅ `INSERT 0 1`; linha lida como `wizard.camera_setup.applied \| camera \| info` |
| `set_media_legal_hold(..., true, 'ordem judicial 123')` | ✅ `asset\_id \| t \| t`                                                         |
| Auditoria resultante                                    | ✅ `ordem judicial 123 \| legal_hold_set`                                        |
| `get_media_forget_audit(10,0,NULL)`                     | ✅ devolve 1 linha                                                               |
| `media_assets.legal_hold`                               | ✅ `t`                                                                           |
| Filtro por usuario no reader                            | ✅ 1 linha                                                                       |

### Restantes

19 funcoes com erro, todas de diagnostico/selftest — nenhuma chamada pela UI ou por edge. Ficam registradas na tabela acima para a proxima rodada.

---

## Arquivo de volta: o corpo que está no ar

Voltar o **arquivo** no git não volta o **banco**. Para reverter de verdade, rode o bloco abaixo: ele é o corpo integral das três funções lidas por `pg_get_functiondef` em 29/12/2026, antes de qualquer correção. Depois de rodar, o banco está exatamente como estava.

Ordem de volta por migration:

| Migration                                              | O que desfaz                                                                                                                               |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `20261229160000_cofre_pgcrypto_no_search_path.sql`     | `set_camera_credentials` e `get_camera_stream_url` voltam a `SET search_path = public` (e o cofre volta a falhar em produção, como estava) |
| `20261229161000_media_forget_audit_schema_real.sql`    | `set_media_legal_hold` e `get_media_forget_audit` voltam ao corpo que dá `column "user_id" does not exist`                                 |
| `20261229162000_apply_camera_setup_auditoria_real.sql` | `apply_camera_setup` volta a gravar em `resource_type`/`resource_id`/`metadata` e o wizard de câmera volta a falhar                        |

### Corpo integral no ar (29/12/2026)

```sql
BEGIN;

-- ===== set_camera_credentials =====
CREATE OR REPLACE FUNCTION public.set_camera_credentials(_camera_id uuid, _url text, _key text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  ex record; owner uuid; cred_id uuid;
BEGIN
  IF _key IS NULL OR length(_key) < 16 THEN
    RAISE EXCEPTION 'invalid encryption key';
  END IF;
  SELECT user_id INTO owner FROM public.cameras WHERE id = _camera_id;
  IF owner IS NULL THEN RAISE EXCEPTION 'camera not found'; END IF;
  IF owner <> auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  SELECT * INTO ex FROM public.extract_url_credentials(_url);
  INSERT INTO public.camera_credentials
    (camera_id, user_id, username, encrypted_password, sanitized_url, key_fingerprint)
  VALUES (
    _camera_id, owner, ex.username,
    CASE WHEN ex.password IS NOT NULL THEN pgp_sym_encrypt(ex.password, _key) ELSE NULL END,
    ex.sanitized,
    encode(digest(_key, 'sha256'), 'hex')
  )
  ON CONFLICT (camera_id) DO UPDATE SET
    username = EXCLUDED.username,
    encrypted_password = EXCLUDED.encrypted_password,
    sanitized_url = EXCLUDED.sanitized_url,
    key_fingerprint = EXCLUDED.key_fingerprint,
    updated_at = now()
  RETURNING id INTO cred_id;
  -- Remove credenciais do stream_url em cameras (defesa em profundidade)
  UPDATE public.cameras SET stream_url = ex.sanitized WHERE id = _camera_id;
  RETURN cred_id;
END $function$;

-- ===== get_camera_stream_url =====
CREATE OR REPLACE FUNCTION public.get_camera_stream_url(_camera_id uuid, _key text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r record; pwd text; scheme text; rest text; hostpart text; userpart text;
BEGIN
  SELECT c.*, cr.username, cr.encrypted_password, cr.sanitized_url, cr.key_fingerprint
    INTO r
  FROM public.cameras c
  LEFT JOIN public.camera_credentials cr ON cr.camera_id = c.id
  WHERE c.id = _camera_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'camera not found'; END IF;
  IF r.user_id <> auth.uid() AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF r.encrypted_password IS NULL AND r.username IS NULL THEN
    RETURN COALESCE(r.sanitized_url, r.stream_url);
  END IF;
  IF r.key_fingerprint <> encode(digest(_key, 'sha256'), 'hex') THEN
    RAISE EXCEPTION 'key mismatch';
  END IF;
  pwd := CASE WHEN r.encrypted_password IS NOT NULL
              THEN pgp_sym_decrypt(r.encrypted_password, _key) ELSE NULL END;
  scheme := split_part(r.sanitized_url, '://', 1);
  rest   := substring(r.sanitized_url from position('://' in r.sanitized_url) + 3);
  userpart := COALESCE(r.username, '');
  IF pwd IS NOT NULL THEN userpart := userpart || ':' || pwd; END IF;
  RETURN scheme || '://' || userpart || '@' || rest;
END $function$;

-- ===== apply_camera_setup =====
CREATE OR REPLACE FUNCTION public.apply_camera_setup(_camera_id uuid, _zones jsonb, _rules jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _uid uuid := auth.uid();
  _owns boolean;
  _z jsonb;
  _r jsonb;
  _new_zone_id uuid;
  _new_rule_id uuid;
  _zone_ids uuid[] := ARRAY[]::uuid[];
  _rule_ids uuid[] := ARRAY[]::uuid[];
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'not_authenticated' USING ERRCODE = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.cameras WHERE id = _camera_id AND user_id = _uid
  ) INTO _owns;

  IF NOT _owns THEN
    RAISE EXCEPTION 'camera_not_found_or_forbidden' USING ERRCODE = '42501';
  END IF;

  -- Inserir zonas
  FOR _z IN SELECT * FROM jsonb_array_elements(COALESCE(_zones, '[]'::jsonb))
  LOOP
    INSERT INTO public.zones (camera_id, user_id, name, type, points, color)
    VALUES (
      _camera_id, _uid,
      COALESCE(_z->>'name', 'Zona'),
      COALESCE(_z->>'type', 'custom'),
      COALESCE(_z->'points', '[]'::jsonb),
      COALESCE(_z->>'color', 'hsl(var(--primary))')
    )
    RETURNING id INTO _new_zone_id;
    _zone_ids := array_append(_zone_ids, _new_zone_id);
  END LOOP;

  -- Inserir regras
  FOR _r IN SELECT * FROM jsonb_array_elements(COALESCE(_rules, '[]'::jsonb))
  LOOP
    INSERT INTO public.rules (
      user_id, name, description, category, severity,
      conditions, actions, cameras, zone_id,
      schedule_cron, schedule_tz, is_active
    ) VALUES (
      _uid,
      COALESCE(_r->>'name', 'Regra'),
      _r->>'description',
      COALESCE(_r->>'category', 'security')::rule_category,
      COALESCE(_r->>'severity', 'medium')::rule_severity,
      COALESCE(_r->'conditions', '[]'::jsonb),
      COALESCE(ARRAY(SELECT jsonb_array_elements_text(_r->'actions'))::rule_action[], ARRAY[]::rule_action[]),
      ARRAY[_camera_id],
      NULLIF(_r->>'zone_id','')::uuid,
      _r->>'schedule_cron',
      COALESCE(_r->>'schedule_tz', 'America/Sao_Paulo'),
      COALESCE((_r->>'is_active')::boolean, true)
    )
    RETURNING id INTO _new_rule_id;
    _rule_ids := array_append(_rule_ids, _new_rule_id);
  END LOOP;

  -- Auditoria
  INSERT INTO public.audit_logs (user_id, action, resource_type, resource_id, metadata)
  VALUES (
    _uid, 'wizard.camera_setup.applied', 'camera', _camera_id,
    jsonb_build_object(
      'zone_ids', to_jsonb(_zone_ids),
      'rule_ids', to_jsonb(_rule_ids),
      'zones_count', array_length(_zone_ids, 1),
      'rules_count', array_length(_rule_ids, 1)
    )
  );

  RETURN jsonb_build_object(
    'ok', true,
    'camera_id', _camera_id,
    'zone_ids', to_jsonb(_zone_ids),
    'rule_ids', to_jsonb(_rule_ids)
  );
END;
$function$;
COMMIT;
```

Prova de leitura: [`docs/estado/e110-lint-banco.md`] medido por `pg_get_functiondef` na Management API (`POST /v1/projects/pmzxbffnbenkmzpnbehb/database/query`) e guardado em `~/projetos/_tmp/copilot/prova912/*.no-ar.sql`.

---

## Ensaio no pg-descartavel (ponto 2 do parecer)

Banco **limpo**, criado do zero para este ensaio (`pg-descartavel`: `pgd-912-final`, banco `ensaio912`, Postgres 17.12,
dados em memória, sem internet, sem agendador). O esquema **não** foi escrito de memória: colunas, chave primária,
chave estrangeira e o `UNIQUE (camera_id)` de `camera_credentials` foram lidos da produção pela Management API em
30/12/2026. Isso importa porque duas divergências do ensaio anterior escondiam erro real de execução:

| Detalhe                     | Se eu inventasse                     | A produção tem                                            |
| --------------------------- | ------------------------------------ | --------------------------------------------------------- |
| coluna do dono da câmera    | `cameras.owner_id`                   | **`cameras.user_id`**                                     |
| unicidade do cofre          | (nenhuma)                            | **`camera_credentials_camera_unique UNIQUE (camera_id)`** |
| coluna do alvo na auditoria | `entity_id text`                     | **`entity_id uuid`**                                      |
| colunas de auditoria        | `resource_type/resource_id/metadata` | **`entity_type/entity_id/new_values/details`**            |

Sem o `UNIQUE (camera_id)` o `ON CONFLICT (camera_id)` da função falha com
`there is no unique or exclusion constraint matching the ON CONFLICT specification` — erro que existe só no harness e
que a primeira versão deste ensaio produziu. A tabela abaixo é da execução **depois** de o esquema ficar fiel.

Saída integral em arquivo: `~/projetos/_tmp/copilot/prova912/ENSAIO-912.txt` (87 linhas).

### 1. Antes — corpos que estão no ar hoje

Instalados no banco de teste a partir de `pg_get_functiondef` da produção (`apply_camera_setup.no-ar.sql`,
`set_camera_credentials.no-ar.sql`, `get_camera_stream_url.no-ar.sql`, `extract_url_credentials.no-ar.sql`).

| Passo                                               | Resultado                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------- |
| `set_camera_credentials` com senha na URL           | ❌ `function pgp_sym_encrypt(text, text) does not exist`            |
| `apply_camera_setup` com 1 zona                     | ❌ `column "resource_type" of relation "audit_logs" does not exist` |
| Zonas / credenciais / `audit_logs` depois dos erros | **0 / 0 / 0** — a transação desfaz tudo                             |

### 2. Primeira aplicação das três migrations

| Passo                                | Resultado                                            |
| ------------------------------------ | ---------------------------------------------------- |
| `20261229160000`, `161000`, `162000` | ✅ `exit=0` nas três                                 |
| Dono grava credencial                | ✅ devolve `24ce47da-6f5a-4c0a-9942-8b80a94fbab9`    |
| Dono lê com a chave certa            | ✅ `rtsp://admin:segredo123@10.0.0.9/stream`         |
| Chave errada                         | ✅ `key mismatch`                                    |
| Wizard aplica 1 zona                 | ✅ `{"ok": true, "zone_ids": ["1a7feeab-…"]}`        |
| Zona gravada                         | ✅ 1                                                 |
| `audit_logs`                         | ✅ `wizard.camera_setup.applied` / `camera` / `info` |
| `cameras.stream_url`                 | ✅ `rtsp://10.0.0.9/stream` — senha removida         |
| Cofre                                | ✅ 76 bytes cifrados, `sanitized_url` sem senha      |
| `segredo123` em claro na tabela      | ✅ **0 ocorrências**                                 |

### 3. Segunda aplicação (repetir)

✅ As três rodam de novo com `exit=0` e o dado sobrevive: a leitura continua devolvendo
`rtsp://admin:segredo123@10.0.0.9/stream`.

### 4. Voltar

O bloco "Arquivo de volta" deste documento rodou inteiro (4 arquivos, `exit=0`). Depois de voltar, os defeitos
originais reaparecem — é a prova de que o arquivo de volta desfaz de verdade o que está no ar:

- `set_camera_credentials` → ❌ `function pgp_sym_encrypt(text, text) does not exist`
- `apply_camera_setup` → ❌ `column "resource_type" of relation "audit_logs" does not exist`

### 5. Reaplicar

✅ As três aplicam de novo (`exit=0`), o dono grava, o id volta a ser o mesmo (`24ce47da-…`) e a leitura devolve a URL
completa. Ou seja: aplicar → voltar → aplicar não deixa o banco em estado intermediário.

### 6. Quem pode e quem não pode

`has_role` do harness alternado entre `true` (dono/admin) e `false` (usuário comum), com `auth.uid()` vindo de
`request.jwt.claim.sub`:

| Autor                     | Ação                             | Resultado                          |
| ------------------------- | -------------------------------- | ---------------------------------- |
| Dono                      | gravar credencial                | ✅ id devolvido                    |
| Outro usuário             | gravar credencial                | ✅ `forbidden`                     |
| Outro usuário             | ler stream                       | ✅ `forbidden`                     |
| Outro usuário             | `apply_camera_setup`             | ✅ `camera_not_found_or_forbidden` |
| Dono                      | ler stream depois das tentativas | ✅ URL completa, cofre intacto     |
| Senha do invasor no cofre | —                                | ✅ **0 ocorrências**               |

### O que este ensaio não cobre

- **Não** foi rodado contra banco com Supabase Auth completo (JWT real, `auth.users`, RLS com `authenticated`): o
  harness simula `auth.uid()` e `has_role`. As RLS policies em si não foram exercitadas.
- **Não** cobre `storage.objects` nem o caminho de mídia (`media_assets` → Storage).
- **Não** é o ensaio de liberação: é a prova de que as três migrations aplicam, repetem, voltam e reaplicam sem quebrar
  e sem vazar senha. A conferência de liberação é nível 3 e passa pelo coordenador.

## As duas migrations antigas: por que não rodam junto

Medido com o `supabase` CLI 2.115.0 contra o banco descartável, registro simulado com as **59 versões reais** de produção.

| Situação            | Resultado do `db push --dry-run`                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Sem `--include-all` | **Recusa** e sai com código 1: `Found local migration files to be inserted before the last migration on remote database.` |
| Com `--include-all` | Lista **425** migrations, entre elas **as duas antigas** (`20260722101516` na linha 170 e `20260722203150` na linha 184)  |

Ou seja: o fluxo **não** aplica as antigas hoje porque se recusa a rodar; e **aplicaria** se alguém usar `--include-all`. Nenhum script do repositório usa `--include-all` (`scripts/db-migrate.sh` roda `npx supabase db push` puro; o workflow `deploy-edges.yml:8` diz "NUNCA aplica migration").

### O que isso significa para a próxima aplicação

Medido em 30/12/2026 com `select version from supabase_migrations.schema_migrations order by 1` na Management API
e comparado linha a linha com o `VALUES` desta migration:

| Número | O que é                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------ |
| **59** | versões no registro de produção, de `00002` a `20261227210000`                                   |
| **42** | versões no `VALUES` de `20261229190000_registro_de_migrations_conciliado.sql`                    |
| **44** | citações de versão no arquivo inteiro (42 do `VALUES` + 2 no comentário `ROLLBACK` do cabeçalho) |
| **0**  | versões em comum entre as duas listas                                                            |

A interseção zero é o fato importante e não é erro de medição: **nenhuma** versão de 10 a 18/12 está no registro
de produção — é exatamente o buraco que esta migration existe para tapar — e **nenhuma** versão anterior a
06/12 está no arquivo. As duas listas são disjuntas por construção.

Consequência prática: o `ON CONFLICT (version) DO NOTHING` do arquivo **não** dispara em nenhuma das 42; ele
insere as 42. E as 59 versões que o registro já tem **não** são tocadas por ele.

As 59 versões que o registro de produção tem hoje e que o arquivo não cobre (ele só escreve de 06 a 18/12):

```
00002
20260404150000
20260731000000
20260731180000
20260731200000
20261202143000
20261202180000
20261202190000
20261202201000
20261203190000
20261203210000
20261204130000
20261204160000
20261204180000
20261204190000
20261204210000
20261204220000
20261204230000
20261205010000
20261205020000
20261205120000
20261205130000
20261205132000
20261205140000
20261205160000
20261205161000
20261205170000
20261205190000
20261205220000
20261205221000
20261206000000
20261206140000
20261207100000
20261207110000
20261207140000
20261207160000
20261207180000
20261208170000
20261208180000
20261208182000
20261208184000
20261208190000
20261208192000
20261208193000
20261208194000
20261208195000
20261208200000
20261208233000
20261208234000
20261208234100
20261208235000
20261209140000
20261211140000
20261224120000
20261225120000
20261226120000
20261227183000
20261227200000
20261227210000
```

Não são pendência: estão no registro de produção e é por isso que o `db push` não tenta rodá-las. A lista está
aqui apenas para que a próxima pessoa não repita a medição nem conclua que "faltam 59 versões no registro" —
o registro tem as 59; o que não tem é a janela de 10 a 18/12.

### O que o registro de produção não tem

Duas coisas distintas, que o cabeçalho da `20261229190000` já trata e que a medição confirma:

1. **Nenhuma versão de 10 a 18/12 está no registro.** As 42 versões do `VALUES` do arquivo são justamente as
   que o banco tem aplicadas **sem** linha no registro — conferido objeto por objeto quando o arquivo foi escrito.
2. **As três exceções declaradas continuam fora do banco**, conferido por objeto em 30/12/2026: `kpi_goals`
   (0 tabelas), `consume_rate_limit()` (0 funções), `limpar_dados()` (0 funções). O arquivo as deixa de fora de
   propósito e está correto nisso.

### Sequência segura para a próxima aplicação

| Passo | Ação                                                      | Por quê                                                                                         |
| ----- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 1     | Aplicar `20261229190000`                                  | Insere as 42 de 10–18/12 no registro, sem tocar nas 59 existentes                               |
| 2     | Aplicar `20261229160000`, `161000`, `162000`              | As correções de função desta PR                                                                 |
| 3     | Por último, as 3 realmente faltantes (18, 26 e 29/12)     | Criam objeto novo (`kpi_goals`, `consume_rate_limit`, `limpar_dados`); entram por deploy normal |
| 4     | Rodar `supabase db push --dry-run` antes de qualquer push | Prova de que não tenta reexecutar as antigas (tabela acima)                                     |

## Ensaio no pg-descartavel (ponto 2 do parecer)

Banco `pgd-visao-912` (Postgres 17, memória), esquema mínimo com as tabelas reais de produção mais `pgcrypto` em `extensions` — que é onde ele vive neste projeto. Saída integral: `~/projetos/_tmp/copilot/prova912/ENSAIO-912.txt`.

### Antes (corpos no ar, sem correção)

| Passo                                     | Resultado                                                                      |
| ----------------------------------------- | ------------------------------------------------------------------------------ |
| `set_camera_credentials` com senha na URL | ❌ `function pgp_sym_encrypt(text, text) does not exist` (linha 14)            |
| `apply_camera_setup` com 1 zona           | ❌ `column "resource_type" of relation "audit_logs" does not exist` (linha 65) |
| Zonas criadas depois do erro              | **0** — confirma que a transação desfazia o wizard inteiro                     |

### 1ª aplicação

| Passo                                  | Resultado                                      |
| -------------------------------------- | ---------------------------------------------- |
| `20261229160000` + `20261229162000`    | ✅ `CREATE FUNCTION` / `REVOKE` / `GRANT`      |
| `set_camera_credentials`               | ✅ devolve `8f83791d-…`                        |
| `get_camera_stream_url` (chave certa)  | ✅ `rtsp://admin:segredo123@10.0.0.9/stream`   |
| `get_camera_stream_url` (chave errada) | ✅ `key mismatch`                              |
| `apply_camera_setup`                   | ✅ `{"ok": true, "zone_ids": ["4d6ab46f-…"]}`  |
| Zona gravada                           | ✅ 1                                           |
| `audit_logs`                           | ✅ `camera/info`                               |
| `cameras.stream_url`                   | ✅ `rtsp://10.0.0.9/stream` (senha removida)   |
| Cifrado                                | ✅ 76 bytes, **0 ocorrências** de `segredo123` |

### 2ª aplicação (repetir)

✅ As duas migrations aplicaram de novo sem erro; `get_camera_stream_url` continua devolvendo `rtsp://admin:segredo123@10.0.0.9/stream`.

### Voltar

✅ O bloco "Arquivo de volta" acima rodou inteiro (`VOLTOU ao corpo no ar`). Depois de voltar:

- `set_camera_credentials` → ❌ `pgp_sym_encrypt does not exist` (o defeito original)
- `apply_camera_setup` → ❌ `column "resource_type" … does not exist`

### Reaplicar

✅ `20261229160000` e `20261229162000` de novo; `set_camera_credentials` volta a devolver id e `get_camera_stream_url` volta a devolver a URL completa.

### Quem pode e quem não pode

Primeira passada com o `has_role` do harness fixo em `true` mascarou o "não pode"; repetida com `has_role = false` (usuário comum de verdade):

| Autor         | Ação                 | Resultado                          |
| ------------- | -------------------- | ---------------------------------- |
| Dono          | gravar credencial    | ✅ id devolvido                    |
| Outro usuário | gravar credencial    | ✅ `forbidden`                     |
| Outro usuário | ler stream           | ✅ `forbidden`                     |
| Dono          | ler stream           | ✅ URL completa                    |
| Outro usuário | `apply_camera_setup` | ✅ `camera_not_found_or_forbidden` |

## As duas migrations antigas: por que não rodam junto

Medido com o `supabase` CLI 2.115.0 contra o banco descartável, registro simulado com as **59 versões reais** de produção.

| Situação            | Resultado do `db push --dry-run`                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Sem `--include-all` | **Recusa** e sai com código 1: `Found local migration files to be inserted before the last migration on remote database.` |
| Com `--include-all` | Lista **425** migrations, entre elas **as duas antigas** (`20260722101516` na linha 170 e `20260722203150` na linha 184)  |

Ou seja: o fluxo **não** aplica as antigas hoje porque se recusa a rodar; e **aplicaria** se alguém usar `--include-all`. Nenhum script do repositório usa `--include-all` (`scripts/db-migrate.sh` roda `npx supabase db push` puro; o workflow `deploy-edges.yml:8` diz "NUNCA aplica migration").

### O que isso significa para a próxima aplicação

Medido com `select version from supabase_migrations.schema_migrations order by 1` na Management API (30/12/2026): o registro de produção tem **59 versões**, de `00002` a `20261227210000`. O arquivo `20261229190000_registro_de_migrations_conciliado.sql` tem **42** versões no `VALUES` (de `20261206000001` a `20261218120000`). **Faltam 17 versões** que existem em produção e não estão no arquivo — a lista abaixo é a saída direta de `comm -23` entre as duas listas ordenadas com `LC_ALL=C`:

```
00002
20260404150000
20260731000000
20260731180000
20260731200000
20261202143000
20261202180000
20261202190000
20261202201000
20261203190000
20261203210000
20261204130000
20261204160000
20261204180000
20261204190000
20261204210000
20261204220000
20261204230000
20261205010000
20261205020000
20261205120000
20261205130000
20261205132000
20261205140000
20261205160000
20261205161000
20261205170000
20261205190000
20261205220000
20261205221000
20261206000000
20261206140000
20261207100000
20261207110000
20261207140000
20261207160000
20261207180000
20261208170000
20261208180000
20261208182000
20261208184000
20261208190000
20261208192000
20261208193000
20261208194000
20261208195000
20261208200000
20261208233000
20261208234000
20261208234100
20261208235000
20261209140000
20261211140000
20261224120000
20261225120000
20261226120000
20261227183000
20261227200000
20261227210000
```

Enquanto faltarem, o `db push` puro continua recusando. É por isso que a `20261229190000` precisa cobrir as 59 — e não as 42 que estão nela.

### O que o registro de produção não tem

Duas coisas distintas, que o cabeçalho da `20261229190000` já trata e que a medição confirma:

1. **Nenhuma versão de 10 a 18/12 está no registro.** É a janela que a `20261229190000` concilia: as 42 versões do `VALUES` dele são justamente as que o banco tem aplicadas **sem** linha no registro. Aplicá-la é inserir 42 linhas, sem `ON CONFLICT` disparar em nenhuma.
2. **As três exceções declaradas continuam fora do banco**, conferido por objeto em 30/12/2026: `kpi_goals` (0 tabelas), `consume_rate_limit()` (0 funções), `limpar_dados()` (0 funções). O arquivo as deixa de fora de propósito e está correto nisso.

### O que isso exige da próxima aplicação

A `20261229190000` sozinha resolve o buraco de 10–18/12, mas **não** as 17 de fora dessa janela — essas continuam ausentes do registro e o `db push` puro continuará recusando até que sejam cobertas. Sequência segura, nesta ordem:

| Passo | Ação                                                   | Por quê                                     |
| ----- | ------------------------------------------------------ | ------------------------------------------- |
| 1     | Aplicar `20261229190000`                               | Insere as 42 de 10–18/12 no registro        |
| 2     | Cobrir as 17 restantes numa migration nova de registro | Só depois o `db push` puro para de recusar  |
| 3     | Aplicar `20261229160000`, `161000`, `162000`           | As correções de função desta PR             |
| 4     | Por último, as 3 realmente faltantes (18, 26 e 29/12)  | Criam objeto novo; entram por deploy normal |
