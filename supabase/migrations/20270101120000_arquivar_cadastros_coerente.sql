-- Complemento do resgate das câmeras, gravadores e pessoas (#1040) depois da
-- 20270101024000 e da 20261229200000 (regras, placas e leituras, que já está na main).
--
-- O que a 20270101024000 sozinha deixava faltando, porque foi escrita antes de a lista de tabelas
-- que arquivam ficar genérica (public.tabela_arquiva):
--   (1) `desarquivar` só aceitava lista escrita à mão. Placa ("Esta placa já está cadastrada de novo")
--       e esquema de alarme não voltavam: "Tabela desconhecida".
--   (2) A lista das câmeras contava duas vezes quando o gravador leva a câmera junto.
-- Aqui a lista e a recusa saem do que o banco diz (`tabela_arquiva`), com o mesmo resultado para
-- alertas, análises, reconhecimentos, zonas, eventos, câmeras, gravadores, pessoas e rostos.
-- `resumo_arquivados` não muda: a versão da 20261229200000 já cobre toda tabela que arquiva.
--
-- ROLLBACK: ver supabase/volta/20270101120000_arquivar_cadastros_coerente.volta.sql

BEGIN;

-- 1. Desfazer: toda tabela que arquiva volta pelo mesmo caminho ---------------------------------------
DROP FUNCTION IF EXISTS public.desarquivar(text, timestamptz, uuid);
CREATE FUNCTION public.desarquivar(_tabela text, _arquivado_em timestamptz, _dono uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _n integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Só administradores' USING ERRCODE = '42501';
  END IF;
  IF NOT public.tabela_arquiva(coalesce(_tabela, '')) THEN
    RAISE EXCEPTION 'Tabela desconhecida' USING ERRCODE = '22023';
  END IF;

  -- Câmera ativa em gravador arquivado, zona em câmera arquivada ou rosto de pessoa arquivada não podem
  -- existir: primeiro volta o dono.
  IF EXISTS (
    SELECT 1 FROM public.cameras c JOIN public.nvrs n ON n.id = c.nvr_id
     WHERE _tabela = 'cameras' AND c.archived_at = _arquivado_em AND c.user_id = _dono
       AND n.archived_at IS NOT NULL
    UNION ALL
    SELECT 1 FROM public.zones z JOIN public.cameras c ON c.id = z.camera_id
     WHERE _tabela = 'zones' AND z.archived_at = _arquivado_em AND z.user_id = _dono
       AND c.archived_at IS NOT NULL
    UNION ALL
    SELECT 1 FROM public.face_embeddings f JOIN public.registered_persons g ON g.id = f.person_id
     WHERE _tabela = 'face_embeddings' AND f.archived_at = _arquivado_em AND f.user_id = _dono
       AND g.archived_at IS NOT NULL
  ) THEN
    RAISE EXCEPTION 'Desfaça antes o arquivamento %', CASE _tabela
      WHEN 'cameras' THEN 'do gravador desta câmera'
      WHEN 'zones' THEN 'da câmera desta zona'
      ELSE 'da pessoa deste rosto' END USING ERRCODE = '55000';
  END IF;

  IF _tabela IN ('nvrs', 'cameras', 'zones') THEN
    UPDATE public.zone_events e
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.zones z
      LEFT JOIN public.cameras c ON c.id = z.camera_id
      LEFT JOIN public.nvrs n ON n.id = c.nvr_id
     WHERE z.id = e.zone_id AND z.archived_at = _arquivado_em AND e.archived_at = _arquivado_em
       AND CASE _tabela WHEN 'zones' THEN z.user_id = _dono
                        WHEN 'cameras' THEN c.user_id = _dono AND c.archived_at = _arquivado_em
                        ELSE n.user_id = _dono AND n.archived_at = _arquivado_em END;
  END IF;
  IF _tabela IN ('nvrs', 'cameras') THEN
    UPDATE public.zones z
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.cameras c
      LEFT JOIN public.nvrs n ON n.id = c.nvr_id
     WHERE c.id = z.camera_id AND c.archived_at = _arquivado_em AND z.archived_at = _arquivado_em
       AND CASE _tabela WHEN 'cameras' THEN c.user_id = _dono
                        ELSE n.user_id = _dono AND n.archived_at = _arquivado_em END;
  ELSIF _tabela = 'registered_persons' THEN
    UPDATE public.face_embeddings f
       SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
      FROM public.registered_persons g
     WHERE g.id = f.person_id AND g.user_id = _dono
       AND g.archived_at = _arquivado_em AND f.archived_at = _arquivado_em;
  END IF;
  BEGIN
    IF _tabela = 'nvrs' THEN
      UPDATE public.cameras c
         SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
        FROM public.nvrs n
       WHERE n.id = c.nvr_id AND n.user_id = _dono
         AND n.archived_at = _arquivado_em AND c.archived_at = _arquivado_em;
    END IF;
    EXECUTE format(
      'UPDATE public.%I SET archived_at = NULL, archived_by = NULL, archived_reason = NULL
        WHERE archived_at = $1 AND user_id = $2', _tabela)
      USING _arquivado_em, _dono;
    GET DIAGNOSTICS _n = ROW_COUNT;
  EXCEPTION WHEN unique_violation THEN
    IF _tabela = 'registered_plates' THEN
      RAISE EXCEPTION 'Esta placa já está cadastrada de novo: apague o cadastro novo antes de desfazer'
        USING ERRCODE = '23505';
    END IF;
    RAISE EXCEPTION 'O canal do gravador já está em uso por outra câmera' USING ERRCODE = '23505';
  END;

  IF _n > 0 THEN
    INSERT INTO public.audit_logs (user_id, action, entity_type, details)
    VALUES (auth.uid(), 'dados.desarquivados', _tabela,
            jsonb_build_object('linhas', _n, 'arquivado_em', _arquivado_em, 'dono', _dono));
  END IF;
  RETURN _n;
END;
$$;

-- 2. Lista do administrador: cada item uma vez só -----------------------------------------------------
-- A 20270101024000 desenhou zona, câmera e rosto "que foram com o dono" como coluna da lista; a
-- 20261229200000 os exclui com `IS DISTINCT FROM`. Somadas, a câmera que foi com o gravador na mesma
-- marca entrava duas vezes. Passam a valer as regras da 20261229200000.
DROP FUNCTION IF EXISTS public.listar_arquivados();
CREATE FUNCTION public.listar_arquivados()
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
  IF _linhas IS NULL THEN
    RETURN;
  END IF;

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

REVOKE ALL ON FUNCTION public.desarquivar(text, timestamptz, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.listar_arquivados() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.desarquivar(text, timestamptz, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.listar_arquivados() TO authenticated;

COMMIT;