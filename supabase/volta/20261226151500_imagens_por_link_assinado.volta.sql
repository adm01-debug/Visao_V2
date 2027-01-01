-- Desfazer de 20261226151500_imagens_por_link_assinado.sql
--
-- Devolve o estado anterior das pastas clips, face-photos e snapshots:
-- buckets publicos e as policies originais de 00002_storage_buckets.sql.
-- Nenhum arquivo e apagado: so regras de storage.buckets e storage.objects.

BEGIN;

UPDATE storage.buckets
   SET public = true
 WHERE id IN ('clips', 'face-photos', 'snapshots')
   AND public IS DISTINCT FROM true;

DROP POLICY IF EXISTS "imagens_leitura_por_papel_e_empresa" ON storage.objects;

DROP POLICY IF EXISTS "Public read access for clips" ON storage.objects;
CREATE POLICY "Public read access for clips"
ON storage.objects FOR SELECT
USING (bucket_id = 'clips');

DROP POLICY IF EXISTS "Authenticated upload for clips" ON storage.objects;
CREATE POLICY "Authenticated upload for clips"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'clips');

DROP POLICY IF EXISTS "Authenticated update for clips" ON storage.objects;
CREATE POLICY "Authenticated update for clips"
ON storage.objects FOR UPDATE
USING (bucket_id = 'clips');

DROP POLICY IF EXISTS "Authenticated delete for clips" ON storage.objects;
CREATE POLICY "Authenticated delete for clips"
ON storage.objects FOR DELETE
USING (bucket_id = 'clips');

DROP POLICY IF EXISTS "Public read access for face-photos" ON storage.objects;
CREATE POLICY "Public read access for face-photos"
ON storage.objects FOR SELECT
USING (bucket_id = 'face-photos');

DROP POLICY IF EXISTS "Authenticated upload for face-photos" ON storage.objects;
CREATE POLICY "Authenticated upload for face-photos"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'face-photos');

DROP POLICY IF EXISTS "Authenticated update for face-photos" ON storage.objects;
CREATE POLICY "Authenticated update for face-photos"
ON storage.objects FOR UPDATE
USING (bucket_id = 'face-photos');

DROP POLICY IF EXISTS "Authenticated delete for face-photos" ON storage.objects;
CREATE POLICY "Authenticated delete for face-photos"
ON storage.objects FOR DELETE
USING (bucket_id = 'face-photos');

DROP POLICY IF EXISTS "Public read access for snapshots" ON storage.objects;
CREATE POLICY "Public read access for snapshots"
ON storage.objects FOR SELECT
USING (bucket_id = 'snapshots');

DROP POLICY IF EXISTS "Authenticated upload for snapshots" ON storage.objects;
CREATE POLICY "Authenticated upload for snapshots"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'snapshots');

DROP POLICY IF EXISTS "Authenticated delete for snapshots" ON storage.objects;
CREATE POLICY "Authenticated delete for snapshots"
ON storage.objects FOR DELETE
USING (bucket_id = 'snapshots');

DO $prova$
DECLARE
  v_fora int;
BEGIN
  SELECT count(*) INTO v_fora
    FROM storage.buckets
   WHERE id IN ('clips', 'face-photos', 'snapshots') AND public IS DISTINCT FROM true;
  IF v_fora > 0 THEN
    RAISE EXCEPTION 'volta: % pastas nao voltaram a ser publicas', v_fora;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_policies
              WHERE schemaname = 'storage'
                AND tablename = 'objects'
                AND policyname = 'imagens_leitura_por_papel_e_empresa') THEN
    RAISE EXCEPTION 'volta: a policy nova imagens_leitura_por_papel_e_empresa continua ativa';
  END IF;
END
$prova$;

COMMIT;
