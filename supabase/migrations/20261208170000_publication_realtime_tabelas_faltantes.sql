-- N-443 — tabelas que a UI assina no Realtime ficavam fora da publication.
--
-- Medido em 2026-12-08 no banco de producao: a publication `supabase_realtime`
-- tinha 20 tabelas, todas as que `src/` assina menos tres:
--   * `plate_detections` — usada por usePlateDetections (pagina de Avaliacao/ALPR);
--   * `zones`           — usada pelo editor de zonas e pelo painel de zona;
--   * `dwell_sessions`  — usada pelo painel de permanencia.
-- Sem a tabela na publication o canal abre, o `postgres_changes` nunca entrega e
-- a tela so atualiza no F5. Nao havia erro visivel: o Realtime simplesmente ignora
-- a tabela.
--
-- Idempotente: so adiciona o que existe e ainda nao esta publicado. Rodar de novo
-- nao faz nada (ALTER PUBLICATION ... ADD TABLE de tabela ja publicada daria erro).

-- Alem da publication, seis tabelas assinadas pelo front com filtro por coluna
-- precisavam de REPLICA IDENTITY FULL (sem ela o Realtime nao manda os valores
-- antigos e o filtro do cliente descarta o evento). Alinha com o que a #418
-- previa; idempotente.
-- ROLLBACK:
--   ALTER PUBLICATION supabase_realtime DROP TABLE public.plate_detections;
--   ALTER PUBLICATION supabase_realtime DROP TABLE public.zones;
--   ALTER PUBLICATION supabase_realtime DROP TABLE public.dwell_sessions;
--   ALTER TABLE public.alerts REPLICA IDENTITY DEFAULT;
--   ALTER TABLE public.cameras REPLICA IDENTITY DEFAULT;
--   ALTER TABLE public.camera_events REPLICA IDENTITY DEFAULT;
--   ALTER TABLE public.zone_events REPLICA IDENTITY DEFAULT;
--   ALTER TABLE public.test_mode_sessions REPLICA IDENTITY DEFAULT;
--   ALTER TABLE public.rule_executions REPLICA IDENTITY DEFAULT;

BEGIN;

ALTER TABLE public.alerts REPLICA IDENTITY FULL;
ALTER TABLE public.cameras REPLICA IDENTITY FULL;
ALTER TABLE public.camera_events REPLICA IDENTITY FULL;
ALTER TABLE public.zone_events REPLICA IDENTITY FULL;
ALTER TABLE public.test_mode_sessions REPLICA IDENTITY FULL;
ALTER TABLE public.rule_executions REPLICA IDENTITY FULL;

DO $pub$
DECLARE
  v_tabela text;
  v_tabelas text[] := ARRAY['plate_detections', 'zones', 'dwell_sessions'];
BEGIN
  FOREACH v_tabela IN ARRAY v_tabelas LOOP
    IF EXISTS (
      SELECT 1
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public'
         AND c.relname = v_tabela
         -- 'p' tambem: tabela particionada entra na publication igual.
         AND c.relkind IN ('r', 'p')
    ) AND NOT EXISTS (
      SELECT 1
        FROM pg_publication_tables t
       WHERE t.pubname = 'supabase_realtime'
         AND t.schemaname = 'public'
         AND t.tablename = v_tabela
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_tabela);
      RAISE NOTICE 'publication: % adicionada', v_tabela;
    END IF;
  END LOOP;
END
$pub$;

-- Conferencia: as tres tabelas precisam aparecer aqui.
DO $conf$
DECLARE
  v_faltando text;
BEGIN
  SELECT string_agg(t.tablename, ', ')
    INTO v_faltando
    FROM (VALUES ('plate_detections'), ('zones'), ('dwell_sessions')) AS t(tablename)
   WHERE NOT EXISTS (
     -- `pg_publication_tables` expande tabela particionada nas particoes, entao
     -- o pai nao aparece pelo nome. `pg_publication_rel` lista o pai direto.
     SELECT 1
       FROM pg_publication_rel pr
       JOIN pg_publication pub ON pub.oid = pr.prpubid
       JOIN pg_class c ON c.oid = pr.prrelid
       JOIN pg_namespace ns ON ns.oid = c.relnamespace
      WHERE pub.pubname = 'supabase_realtime'
        AND ns.nspname = 'public'
        AND c.relname = t.tablename
   );
  IF v_faltando IS NOT NULL THEN
    RAISE EXCEPTION 'publication supabase_realtime continua sem: %', v_faltando;
  END IF;
END
$conf$;

COMMIT;
