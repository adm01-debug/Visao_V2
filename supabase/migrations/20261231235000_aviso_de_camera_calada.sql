-- O aviso de câmera que parou de enviar vídeo nunca saía: com uma câmera calada, a rotina parava em
-- "column reference severity is ambiguous" (42702), porque a variável e a coluna têm o mesmo nome.
-- Agora o nome solto é a variável. Troca só esse trecho, a partir do corpo que está no ar, e para se
-- ele mudou.
--
-- ROLLBACK: nenhum. Voltar devolveria o erro; para desligar o aviso, desagendar
-- detect-stale-ingest-publishers.

BEGIN;

DO $$
DECLARE
  _corpo text := pg_get_functiondef('public.detect_stale_ingest_publishers()'::regprocedure);
  _velho constant text := E'\nDECLARE\n  cooldown_hours constant int := 6;';
BEGIN
  IF strpos(_corpo, '#variable_conflict use_variable') > 0 THEN
    RETURN;
  END IF;
  IF length(_corpo) - length(replace(_corpo, _velho, '')) <> length(_velho) THEN
    RAISE EXCEPTION 'detect_stale_ingest_publishers mudou: o trecho esperado não aparece uma única vez';
  END IF;
  EXECUTE replace(_corpo, _velho, E'\n#variable_conflict use_variable' || _velho);
END $$;

COMMIT;
