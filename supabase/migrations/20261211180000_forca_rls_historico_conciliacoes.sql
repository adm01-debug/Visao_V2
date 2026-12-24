-- Onda 236 — Fecha acesso direto ao historico de conciliacoes.
--
-- admission_reconcile_snapshots ja tem RLS ativada e uma policy que nega
-- leitura/escrita via Data API (PostgREST) para anon/authenticated, mas a
-- role authenticated ainda detem GRANT de tabela (INSERT/SELECT/UPDATE/
-- DELETE/TRUNCATE/REFERENCES/TRIGGER) e a RLS nao esta FORCE — ou seja,
-- qualquer conexao direta com o papel authenticated (fora da Data API)
-- ainda le e grava no historico. A foto so deve ser escrita pela rotina
-- SECURITY DEFINER record_admission_reconcile_snapshot (ja revogada da
-- role authenticated na migration 20261210160000).

-- ROLLBACK:
--   GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
--     ON TABLE public.admission_reconcile_snapshots TO authenticated;
--   GRANT INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
--     ON TABLE public.admission_reconcile_snapshots TO anon;
--   ALTER TABLE public.admission_reconcile_snapshots NO FORCE ROW LEVEL SECURITY;
--   (não recomendado — reabre o historico a conexao direta das roles de API)

BEGIN;

ALTER TABLE public.admission_reconcile_snapshots FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admission_reconcile_snapshots FROM authenticated;
REVOKE ALL ON TABLE public.admission_reconcile_snapshots FROM anon;

COMMIT;
