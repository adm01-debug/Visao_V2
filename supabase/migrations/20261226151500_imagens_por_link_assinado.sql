-- Imagens passam a usar link assinado.
--
-- As pastas `clips`, `face-photos` e `snapshots` seguem o mesmo padrao das demais
-- pastas de midia: leitura por link assinado, com regra por papel e por empresa.
--
--   - Leitura do proprio arquivo ({user_id}/...): quem tem papel em user_roles.
--   - Leitura do arquivo de outra pessoa: admin ou manager da mesma organizacao.
--   - Gravacao, troca e remocao: so pelos servicos (service_role). Nenhuma tela
--     grava nessas pastas.
--
-- Nenhum arquivo e nenhuma pasta sao removidos.
--
-- ROLLBACK:
--   DROP POLICY IF EXISTS "imagens_leitura_por_papel_e_empresa" ON storage.objects;
--   (a leitura passa a ser so dos servicos; a definicao original das pastas esta
--   em 00002_storage_buckets.sql)

BEGIN;

UPDATE storage.buckets
   SET public = false
 WHERE id IN ('clips', 'face-photos', 'snapshots')
   AND public IS DISTINCT FROM false;

DROP POLICY IF EXISTS "Public read access for clips" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload for clips" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update for clips" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete for clips" ON storage.objects;

DROP POLICY IF EXISTS "Public read access for face-photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload for face-photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update for face-photos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete for face-photos" ON storage.objects;

DROP POLICY IF EXISTS "Public read access for snapshots" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload for snapshots" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete for snapshots" ON storage.objects;

DROP POLICY IF EXISTS "imagens_leitura_por_papel_e_empresa" ON storage.objects;
CREATE POLICY "imagens_leitura_por_papel_e_empresa" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('clips', 'face-photos', 'snapshots')
    AND (
      (
        (storage.foldername(name))[1] = (SELECT auth.uid())::text
        AND (
          public.has_role((SELECT auth.uid()), 'admin')
          OR public.has_role((SELECT auth.uid()), 'manager')
          OR public.has_role((SELECT auth.uid()), 'operator')
          OR public.has_role((SELECT auth.uid()), 'viewer')
        )
      )
      OR (
        (
          public.has_role((SELECT auth.uid()), 'admin')
          OR public.has_role((SELECT auth.uid()), 'manager')
        )
        AND EXISTS (
          SELECT 1
            FROM public.collab_user_orgs((SELECT auth.uid())) AS minhas(organization_id)
           WHERE public.is_org_member(
                   minhas.organization_id,
                   -- CASE: pasta que nao e um uuid nao pode derrubar a consulta.
                   CASE
                     WHEN (storage.foldername(name))[1]
                          ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                     THEN ((storage.foldername(name))[1])::uuid
                   END
                 )
        )
      )
    )
  );

-- Prova: aborta (e desfaz tudo) se alguma das pastas continuar fora do padrao.
DO $prova$
DECLARE
  v_fora int;
BEGIN
  SELECT count(*) INTO v_fora
    FROM storage.buckets
   WHERE id IN ('clips', 'face-photos', 'snapshots') AND public IS DISTINCT FROM false;
  IF v_fora > 0 THEN
    RAISE EXCEPTION 'pastas de imagem fora do padrao de link assinado: %', v_fora;
  END IF;

  SELECT count(*) INTO v_fora
    FROM pg_policies
   WHERE schemaname = 'storage'
     AND tablename = 'objects'
     AND policyname <> 'imagens_leitura_por_papel_e_empresa'
     AND (COALESCE(qual, '') || COALESCE(with_check, ''))
         ~ '''(clips|face-photos|snapshots)''';
  IF v_fora > 0 THEN
    RAISE EXCEPTION 'regras antigas ainda ativas nas pastas de imagem: %', v_fora;
  END IF;
END
$prova$;

COMMIT;
