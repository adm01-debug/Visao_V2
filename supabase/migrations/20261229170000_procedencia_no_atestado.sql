BEGIN;

-- E163 — o atestado passa a declarar de onde veio cada leitura (pessoa, sensor,
-- modelo, IA). O resumo é coluna derivada do documento, como as demais: o
-- gatilho existente já rejeita documento cuja coluna discorde do selo, então a
-- procedência publicada não pode ser trocada sem quebrar o rootHash.

ALTER TABLE public.timeline_attestations
  ADD COLUMN IF NOT EXISTS provenance_summary jsonb;

COMMENT ON COLUMN public.timeline_attestations.provenance_summary IS
  'Resumo de procedencia declarado no documento (E163). NULL em atestados v1.';

CREATE OR REPLACE FUNCTION public.enforce_timeline_attestation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_doc jsonb := NEW.document;
  v_recomputed text;
  v_stats jsonb;
  v_prov jsonb;
BEGIN
  IF v_doc IS NULL THEN
    RAISE EXCEPTION 'documento_ausente: o atestado precisa do documento selado';
  END IF;
  IF jsonb_typeof(v_doc) <> 'object' THEN
    RAISE EXCEPTION 'documento_invalido: o atestado precisa ser um objeto JSON';
  END IF;
  IF v_doc->>'format' <> 'visao.timeline.attestation' THEN
    RAISE EXCEPTION 'formato_desconhecido: %', COALESCE(v_doc->>'format', '(vazio)');
  END IF;
  IF v_doc->>'rootHash' IS DISTINCT FROM NEW.root_hash THEN
    RAISE EXCEPTION 'selo_divergente: coluna e documento discordam do rootHash';
  END IF;
  IF v_doc->>'attestationId' IS DISTINCT FROM NEW.attestation_id THEN
    RAISE EXCEPTION 'identificador_divergente: coluna e documento discordam do attestationId';
  END IF;

  v_recomputed := public.timeline_attestation_verdict(v_doc);
  IF v_recomputed IS DISTINCT FROM (v_doc->>'verdict') THEN
    RAISE EXCEPTION 'veredito_forjado: documento declara % mas o conteudo produz %',
      COALESCE(v_doc->>'verdict','(vazio)'), v_recomputed;
  END IF;

  NEW.verdict := v_recomputed;
  v_stats := COALESCE(v_doc->'stats', '{}'::jsonb);
  NEW.stays_count := COALESCE((v_stats->>'stays')::int, jsonb_array_length(COALESCE(v_doc->'stays','[]'::jsonb)));
  NEW.confirmed_stays := COALESCE((v_stats->>'confirmedStays')::int, 0);
  NEW.cameras_visited := COALESCE((v_stats->>'camerasVisited')::int, 0);
  NEW.confirmed_dwell_ms := COALESCE((v_stats->>'confirmedDwellMs')::bigint, 0);
  NEW.open_floor_ms := COALESCE((v_stats->>'openFloorMs')::bigint, 0);
  NEW.excluded_readings := COALESCE((v_stats->>'excludedReadings')::int, 0);
  NEW.subject_person_id := NULLIF(v_doc#>>'{subject,personId}', '');
  NEW.subject_label := NULLIF(v_doc#>>'{subject,label}', '');
  NEW.related_export_root_hash := NULLIF(v_doc->>'relatedExportRootHash', '');
  NEW.window_from := (v_doc#>>'{window,fromUtc}')::timestamptz;
  NEW.window_to := (v_doc#>>'{window,toUtc}')::timestamptz;
  NEW.issued_by := COALESCE(NULLIF(v_doc#>>'{issuance,issuedBy}',''), NEW.issued_by);
  NEW.issued_at := COALESCE((v_doc#>>'{issuance,issuedAtUtc}')::timestamptz, now());

  -- Procedencia: derivada do documento, nunca do pedido do cliente.
  v_prov := v_doc->'provenanceSummary';
  IF v_prov IS NULL OR jsonb_typeof(v_prov) <> 'object' THEN
    NEW.provenance_summary := NULL;
  ELSE
    IF COALESCE((v_prov->>'total')::int, 0) <= 0 THEN
      RAISE EXCEPTION 'procedencia_vazia: resumo de procedencia sem leituras';
    END IF;
    IF v_prov ? 'attestable' AND jsonb_typeof(v_prov->'attestable') <> 'boolean' THEN
      RAISE EXCEPTION 'procedencia_invalida: attestable precisa ser booleano';
    END IF;
    NEW.provenance_summary := v_prov;
  END IF;

  IF NEW.window_to < NEW.window_from THEN
    RAISE EXCEPTION 'janela_invertida: fim anterior ao inicio';
  END IF;
  IF NEW.stays_count <> jsonb_array_length(COALESCE(v_doc->'stays','[]'::jsonb)) THEN
    RAISE EXCEPTION 'resumo_divergente: stats.stays nao confere com a lista de permanencias';
  END IF;
  IF NEW.confirmed_stays > NEW.stays_count THEN
    RAISE EXCEPTION 'resumo_divergente: confirmadas acima do total';
  END IF;

  RETURN NEW;
END;
$$;

COMMIT;

-- ROLLBACK:
--   ALTER TABLE public.timeline_attestations DROP COLUMN IF EXISTS provenance_summary;
--   CREATE OR REPLACE FUNCTION public.enforce_timeline_attestation() ... (corpo da migration 20260728161423, sem o bloco de procedencia)
