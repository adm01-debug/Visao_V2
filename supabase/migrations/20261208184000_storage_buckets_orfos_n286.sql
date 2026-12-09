-- =============================================================================
-- N-286 / N-274 - Buckets e policies de Storage vivos em producao sem declaracao
-- =============================================================================
-- Achado em 2026-12-08 comparando `storage.buckets` e `pg_policies` (schema
-- `storage`) de producao (pmzxbffnbenkmzpnbehb) contra o historico de migrations.
--
-- Buckets: 10 em producao, 9 declarados no repo. Faltavam 5:
--   camera-clips, camera-continuous, camera-snapshots, nvr-recordings, site-plans
--   (o proprio `20260727225328_...` diz "bucket ja criado" - foi criado na mao
--   pelo painel e nunca versionado).
-- Policies em `storage.objects`: 40 em producao, 17 sem nenhuma declaracao no repo
--   (12 de camera-clips/camera-continuous/camera-snapshots, 4 de nvr-recordings
--   e avatars_select_own).
--
-- Todos os 5 buckets tem consumidor real no codigo:
--   camera-clips      src/lib/clipStorageUrls.ts:10, src/hooks/clip-recorder/useClipStorage.ts:20
--   camera-snapshots  src/lib/snapshotPersist.ts:11, src/hooks/useFirstSnapshot.ts:35
--   camera-continuous supabase/functions/upload-media/index.ts:23, _shared/storagePurge.ts:11
--   nvr-recordings    supabase/functions/nvr-recording-download/index.ts:53,
--                     supabase/functions/nvr-recording-convert/index.ts:32
--   site-plans        public.site_plans.image_path (20260727225328)
-- Sem esta migracao, um ambiente reconstruido nao teria bucket nem policy: upload
-- de clipe/snapshot/gravacao NVR falha e a leitura de midia existente fica sem
-- acesso. Config de cada bucket copiada de producao (todos privados; site-plans
-- com limite de 20 MiB e allowlist de mime types).
--
-- Idempotente: `ON CONFLICT DO NOTHING` nos buckets e DROP POLICY IF EXISTS
-- antes de cada CREATE POLICY.
--
-- Aplicada em producao? NAO - aguarda aprovacao do dono (regra 8).
--
-- ROLLBACK: `DELETE FROM storage.buckets WHERE id IN ('camera-clips','camera-continuous','camera-snapshots','nvr-recordings','site-plans')` (so funciona com os buckets vazios; o Storage recusa remover bucket com objetos) + `DROP POLICY IF EXISTS` dos 17 nomes recriados abaixo.
-- =============================================================================

BEGIN;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('camera-clips',      'camera-clips',      false, NULL,      NULL),
  ('camera-continuous', 'camera-continuous', false, NULL,      NULL),
  ('camera-snapshots',  'camera-snapshots',  false, NULL,      NULL),
  ('nvr-recordings',    'nvr-recordings',    false, NULL,      NULL),
  ('site-plans',        'site-plans',        false, 20971520,
   ARRAY['image/jpeg','image/png','image/webp','image/svg+xml','application/pdf']::text[])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "avatars_select_own" ON storage.objects;
CREATE POLICY "avatars_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND ((storage.foldername(name))[1] = (auth.uid())::text));
DROP POLICY IF EXISTS "media_camera-clips_select_own" ON storage.objects;
CREATE POLICY "media_camera-clips_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'camera-clips' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-clips_insert_own" ON storage.objects;
CREATE POLICY "media_camera-clips_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'camera-clips' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-clips_update_own" ON storage.objects;
CREATE POLICY "media_camera-clips_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'camera-clips' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)))
  WITH CHECK (bucket_id = 'camera-clips' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-clips_delete_own" ON storage.objects;
CREATE POLICY "media_camera-clips_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'camera-clips' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-continuous_select_own" ON storage.objects;
CREATE POLICY "media_camera-continuous_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'camera-continuous' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-continuous_insert_own" ON storage.objects;
CREATE POLICY "media_camera-continuous_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'camera-continuous' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-continuous_update_own" ON storage.objects;
CREATE POLICY "media_camera-continuous_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'camera-continuous' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)))
  WITH CHECK (bucket_id = 'camera-continuous' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-continuous_delete_own" ON storage.objects;
CREATE POLICY "media_camera-continuous_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'camera-continuous' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-snapshots_select_own" ON storage.objects;
CREATE POLICY "media_camera-snapshots_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'camera-snapshots' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-snapshots_insert_own" ON storage.objects;
CREATE POLICY "media_camera-snapshots_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'camera-snapshots' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-snapshots_update_own" ON storage.objects;
CREATE POLICY "media_camera-snapshots_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'camera-snapshots' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)))
  WITH CHECK (bucket_id = 'camera-snapshots' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "media_camera-snapshots_delete_own" ON storage.objects;
CREATE POLICY "media_camera-snapshots_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'camera-snapshots' AND ((storage.foldername(name))[1] = (auth.uid())::text OR has_role(auth.uid(), 'admin'::app_role)));
DROP POLICY IF EXISTS "nvr_recordings_select_own" ON storage.objects;
CREATE POLICY "nvr_recordings_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'nvr-recordings' AND ((storage.foldername(name))[1] = (auth.uid())::text));
DROP POLICY IF EXISTS "nvr_recordings_insert_own" ON storage.objects;
CREATE POLICY "nvr_recordings_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'nvr-recordings' AND ((storage.foldername(name))[1] = (auth.uid())::text));
DROP POLICY IF EXISTS "nvr_recordings_update_own" ON storage.objects;
CREATE POLICY "nvr_recordings_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'nvr-recordings' AND ((storage.foldername(name))[1] = (auth.uid())::text))
  WITH CHECK (bucket_id = 'nvr-recordings' AND ((storage.foldername(name))[1] = (auth.uid())::text));
DROP POLICY IF EXISTS "nvr_recordings_delete_own" ON storage.objects;
CREATE POLICY "nvr_recordings_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'nvr-recordings' AND ((storage.foldername(name))[1] = (auth.uid())::text));

COMMIT;
