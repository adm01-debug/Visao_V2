-- Excluir regra, placa, leitura de placa, esquema de alarme ou execução de teste passa a arquivar.
-- Continua a 20261229180000 (mesmos gatilhos).
--
-- Regra e esquema arquivados param de agir; placa arquivada deixa de contar como cadastrada e pode ser
-- cadastrada de novo; leitura arquivada sai das listas e da conta de veículo recorrente. O histórico de
-- execuções da regra continua à vista: antes, excluir a regra apagava tudo.
--
-- O resumo, a lista e o desfazer deixam de ter as tabelas escritas uma a uma: valem para toda tabela com
-- o gatilho de arquivar. A próxima tabela só precisa das colunas, dos gatilhos e da policy.
--
-- Volta só com zero arquivados nestas cinco tabelas; senão, desfazer antes. Primeiro, tirar das rotinas
-- do item 4 o trecho acrescentado; depois:
-- ROLLBACK:
--   DROP POLICY "Arquivado fica fora das listas" ON public.rules;
--   DROP POLICY "Arquivado fica fora das listas" ON public.rule_executions;
--   DROP POLICY "Arquivado fica fora das listas" ON public.alarm_schemes;
--   DROP POLICY "Arquivado fica fora das listas" ON public.registered_plates;
--   DROP POLICY "Arquivado fica fora das listas" ON public.plate_detections;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.rules;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.rule_executions;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.alarm_schemes;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.registered_plates;
--   DROP TRIGGER trg_aa_arquivar_no_lugar_de_excluir ON public.plate_detections;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.rules;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.rule_executions;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.alarm_schemes;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.registered_plates;
--   DROP TRIGGER trg_aa_arquivo_so_pelo_servidor ON public.plate_detections;
--   DROP INDEX public.uq_registered_plates_user_plate;
--   CREATE UNIQUE INDEX uq_registered_plates_user_plate ON public.registered_plates (user_id, plate);
--   e recriar, da 20261229180000: resumo_arquivados, listar_arquivados e desarquivar; por fim,
--   DROP FUNCTION public.tabela_arquiva(text). As colunas podem ficar.

BEGIN;

-- 1. Quem, quando e por quê; excluir vira arquivar --------------------------------------------------
DO $$
DECLARE
  _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY[
    'rules', 'rule_executions', 'alarm_schemes', 'registered_plates', 'plate_detections'
  ] LOOP
    EXECUTE format(
      'ALTER TABLE public.%I
         ADD COLUMN IF NOT EXISTS archived_at timestamptz,
         ADD COLUMN IF NOT EXISTS archived_by uuid,
         ADD COLUMN IF NOT EXISTS archived_reason text', _t);
    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS %I ON public.%I (user_id, archived_at) WHERE archived_at IS NOT NULL',
      'idx_' || _t || '_arquivados', _t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivar_no_lugar_de_excluir ON public.%I', _t);
    EXECUTE format(
      'CREATE TRIGGER trg_aa_arquivar_no_lugar_de_excluir BEFORE DELETE ON public.%I
         FOR EACH ROW WHEN (current_user IN (''authenticated'', ''anon'', ''service_role''))
         EXECUTE FUNCTION public.tg_arquivar_no_lugar_de_excluir()', _t);
    EXECUTE format('DROP TRIGGER IF EXISTS trg_aa_arquivo_so_pelo_servidor ON public.%I', _t);
    EXECUTE format(
      'CREATE TRIGGER trg_aa_arquivo_so_pelo_servidor BEFORE INSERT OR UPDATE ON public.%I
         FOR EACH ROW WHEN (current_user IN (''authenticated'', ''anon''))
         EXECUTE FUNCTION public.tg_arquivo_so_pelo_servidor()', _t);
    EXECUTE format('DROP POLICY IF EXISTS "Arquivado fica fora das listas" ON public.%I', _t);
    EXECUTE format(
      'CREATE POLICY "Arquivado fica fora das listas" ON public.%I AS RESTRICTIVE
         FOR SELECT TO authenticated, anon USING (archived_at IS NULL)', _t);
  END LOOP;
END $$;

-- A placa arquivada pode ser cadastrada de novo.
DROP INDEX IF EXISTS public.uq_registered_plates_user_plate;
CREATE UNIQUE INDEX uq_registered_plates_user_plate ON public.registered_plates (user_id, plate)
  WHERE archived_at IS NULL;

-- 2. Uma lista só de tabelas que arquivam: as que têm o gatilho ----------------------------------------
CREATE OR REPLACE FUNCTION public.tabela_arquiva(_tabela text)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
     WHERE c.relnamespace = 'public'::regnamespace AND c.relname = _tabela
       AND t.tgname = 'trg_aa_arquivar_no_lugar_de_excluir'
  );
$$;
REVOKE ALL ON FUNCTION public.tabela_arquiva(text) FROM PUBLIC, anon, authenticated;

-- 3. Explicar, ver e desfazer -------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.resumo_arquivados(
  _tabelas text[],
  _desde timestamptz DEFAULT NULL,
  _ate timestamptz DEFAULT NULL
)
RETURNS TABLE (tabela text, quantidade bigint, arquivado_em timestamptz, arquivado_por text, motivo text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _linhas text;
BEGIN
  -- Sem data própria (câmera, regra, placa), conta em qualquer período.
  SELECT string_agg(format(
           'SELECT %L::text AS t, %s AS quando, archived_at, archived_by, archived_reason
              FROM public.%I WHERE archived_at IS NOT NULL AND user_id = auth.uid()',
           x.t, coalesce(quote_ident(d.coluna), 'NULL::timestamptz'), x.t), ' UNION ALL ')
    INTO _linhas
    FROM (SELECT DISTINCT unnest(_tabelas) AS t) x
    LEFT JOIN LATERAL (
      SELECT a.attname::text AS coluna FROM pg_attribute a
       WHERE a.attrelid = to_regclass(format('public.%I', x.t))
         AND a.attname IN ('timestamp', 'triggered_at') LIMIT 1
    ) d ON true
   WHERE public.tabela_arquiva(x.t);
  IF _linhas IS NULL THEN
    RETURN;
  END IF;
  RETURN QUERY EXECUTE format(
    'SELECT l.t, count(*), l.archived_at,
            CASE WHEN l.archived_by IS NULL THEN ''API''
                 ELSE coalesce(max(p.full_name), ''conta sem nome'') END,
            l.archived_reason
       FROM (%s) l
       LEFT JOIN public.profiles p ON p.user_id = l.archived_by
      WHERE ($1 IS NULL OR l.quando IS NULL OR l.quando >= $1)
        AND ($2 IS NULL OR l.quando IS NULL OR l.quando <= $2)
      GROUP BY l.t, l.archived_at, l.archived_by, l.archived_reason
      ORDER BY l.archived_at DESC', _linhas)
    USING _desde, _ate;
END;
$$;

CREATE OR REPLACE FUNCTION public.listar_arquivados()
RETURNS TABLE (
  tabela text, quantidade bigint, arquivado_em timestamptz, arquivado_por text, motivo text,
  dono uuid, dono_nome text, nomes text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _linhas text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Só administradores' USING ERRCODE = '42501';
  END IF;
  -- O que foi junto com o dono, na mesma marca, volta com ele e não aparece sozinho.
  SELECT string_agg(format(
           'SELECT %L::text AS t, x.user_id AS u, x.archived_at AS em, x.archived_by AS por,
                   x.archived_reason AS pq, %s::text AS nome
              FROM public.%I x %s
             WHERE x.archived_at IS NOT NULL %s',
           c.relname,
           CASE WHEN c.relname = 'face_embeddings' THEN 'd.name'
                ELSE coalesce('x.' || quote_ident(n.coluna), 'NULL') END,
           c.relname,
           CASE WHEN v.pai IS NOT NULL
                THEN format('LEFT JOIN public.%I d ON d.id = x.%I', v.pai, v.coluna) ELSE '' END,
           CASE WHEN v.pai IS NOT NULL
                THEN 'AND d.archived_at IS DISTINCT FROM x.archived_at' ELSE '' END), ' UNION ALL ')
    INTO _linhas
    FROM pg_class c
    LEFT JOIN (VALUES
      ('cameras', 'nvr_id', 'nvrs'),
      ('zones', 'camera_id', 'cameras'),
      ('zone_events', 'zone_id', 'zones'),
      ('face_embeddings', 'person_id', 'registered_persons')
    ) AS v(tabela, coluna, pai) ON v.tabela = c.relname
    LEFT JOIN LATERAL (
      SELECT a.attname::text AS coluna FROM pg_attribute a
       WHERE a.attrelid = c.oid AND a.attname IN ('name', 'plate') LIMIT 1
    ) n ON true
   WHERE c.relnamespace = 'public'::regnamespace AND public.tabela_arquiva(c.relname);

  RETURN QUERY EXECUTE format(
    'SELECT l.t, count(*), l.em,
            CASE WHEN l.por IS NULL THEN ''API'' ELSE coalesce(max(q.full_name), ''conta sem nome'') END,
            l.pq, l.u, max(d.full_name), left(string_agg(DISTINCT l.nome, '', ''), 200)
       FROM (%s) l
       LEFT JOIN public.profiles q ON q.user_id = l.por
       LEFT JOIN public.profiles d ON d.user_id = l.u
      GROUP BY l.t, l.em, l.por, l.pq, l.u
      ORDER BY l.em DESC
      LIMIT 200', _linhas);
END;
$$;

-- 4. Rotinas e funções: troca só o trecho, a partir do corpo no ar, e para se ele mudou ----------------
DO $$
DECLARE
  _troca record;
  _corpo text;
BEGIN
  FOR _troca IN
    SELECT * FROM (VALUES
      -- desfazer vale para toda tabela que arquiva
      ('public.desarquivar',
       E'  IF _tabela IS NULL\n     OR _tabela NOT IN (''alerts'', ''analysis_history'', ''recognition_logs'', ''zones'', ''zone_events'') THEN\n    RAISE EXCEPTION ''Tabela desconhecida'' USING ERRCODE = ''22023'';\n  END IF;',
       E'  IF NOT public.tabela_arquiva(coalesce(_tabela, '''')) THEN\n    RAISE EXCEPTION ''Tabela desconhecida'' USING ERRCODE = ''22023'';\n  END IF;'),
      ('public.desarquivar',
       '    RAISE EXCEPTION ''O canal do gravador já está em uso por outra câmera'' USING ERRCODE = ''23505'';',
       E'    RAISE EXCEPTION ''%'', CASE _tabela\n'
       '      WHEN ''registered_plates'' THEN ''Esta placa já foi cadastrada de novo''\n'
       '      ELSE ''O canal do gravador já está em uso por outra câmera'' END USING ERRCODE = ''23505'';'),
      -- esquema arquivado não admite evento
      ('public.alarm_admit_event',
       'WHERE s.user_id = p_user_id',
       'WHERE s.archived_at IS NULL AND s.user_id = p_user_id'),
      -- veículo recorrente: nem a leitura nem o cadastro arquivado contam
      ('public.evaluate_vehicle_recurrence',
       'AND d.plate IS NOT NULL',
       'AND d.archived_at IS NULL AND d.plate IS NOT NULL'),
      ('public.evaluate_vehicle_recurrence',
       'AND p.is_active AND p.list_type = ''blacklist''',
       'AND p.archived_at IS NULL AND p.is_active AND p.list_type = ''blacklist'''),
      -- importar cópia: a regra arquivada não conta como existente, e a da cópia entra como nova
      ('public.import_settings_backup',
       'IF EXISTS (SELECT 1 FROM public.rules WHERE user_id = caller AND name = btrim(rec->>''name'')) THEN',
       'IF EXISTS (SELECT 1 FROM public.rules WHERE user_id = caller AND archived_at IS NULL AND name = btrim(rec->>''name'')) THEN'),
      ('public.import_settings_backup',
       E'        WHERE user_id = caller AND name = btrim(rec->>''name'');\n        updated := updated + 1;',
       E'        WHERE user_id = caller AND archived_at IS NULL AND name = btrim(rec->>''name'');\n        updated := updated + 1;')
    ) AS v(funcao, velho, novo)
  LOOP
    SELECT pg_get_functiondef(p.oid) INTO STRICT _corpo
      FROM pg_proc p WHERE p.oid = _troca.funcao::regproc;
    CONTINUE WHEN strpos(_corpo, _troca.novo) > 0;
    IF (length(_corpo) - length(replace(_corpo, _troca.velho, ''))) <> length(_troca.velho) THEN
      RAISE EXCEPTION '% mudou: o trecho esperado não aparece uma única vez', _troca.funcao;
    END IF;
    EXECUTE replace(_corpo, _troca.velho, _troca.novo);
  END LOOP;
END $$;

COMMIT;
