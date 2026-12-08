-- =============================================================================
-- N-444 - Tabelas da publicacao Realtime vivas em producao sem declaracao
-- =============================================================================
-- Achado em 2026-12-08: `pg_publication_tables` tem 23 tabelas em
-- `supabase_realtime` (producao pmzxbffnbenkmzpnbehb) e o historico de migrations
-- so faz `ALTER PUBLICATION ... ADD TABLE` para 8 delas. As 15 abaixo entraram
-- pelo painel e ficaram fora do repo.
--
-- Impacto real: `postgres_changes` num tabela fora da publicacao nao entrega
-- nada e nao da erro - a tela abre, mostra o estado inicial e congela. 19 arquivos
-- do front assinam realtime; sem estas linhas, um ambiente reconstruido perde
-- atualizacao ao vivo de: agenda de camera, alertas de evento, grupos de monitor,
-- mascaras de movimento, downloads do NVR, telemetria de preview, pessoas
-- cadastradas, execucoes de regra, timelapse e eventos de zona.
--
-- Idempotente: cada ADD TABLE dentro de DO $pub$ com EXCEPTION duplicate_object
-- (o mesmo padrao ja usado em 20260723181105_f873fa70).
--
-- Aplicada em producao? NAO - aguarda aprovacao do dono (regra 8). Em producao as
-- 15 ja estao na publicacao, entao a migracao e no-op la.
--
-- ROLLBACK: `ALTER PUBLICATION supabase_realtime DROP TABLE public.<tabela>` para
-- cada tabela listada abaixo.
-- =============================================================================

BEGIN;

DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.camera_schedules;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.dwell_sessions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.event_alerts;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.monitor_group_cameras;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.monitor_groups;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.motion_masks;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.nvr_recording_downloads;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.plate_detections;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.preview_telemetry_events;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.registered_persons;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.rule_executions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.timelapse_configs;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.timelapse_videos;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.zone_events;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
DO $pub$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.zones;
EXCEPTION WHEN duplicate_object THEN NULL;
END $pub$;
COMMIT;
