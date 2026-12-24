-- Onda 201 — `timeline_attestations` volta a aceitar apenas insercao e leitura.
--
-- O que a producao mostra hoje (aclexplode da tabela):
--   authenticated = DELETE,INSERT,MAINTAIN,REFERENCES,SELECT,TRIGGER,TRUNCATE,UPDATE
--   anon          = (vazio)
-- O gate `db:check:timeline-attestation` exige `INSERT,SELECT` e reprova o resto.
--
-- A origem nao e um GRANT esquecido no codigo: a tabela nasceu sob
-- `ALTER DEFAULT PRIVILEGES ... IN SCHEMA public` do papel `postgres`, que concede
-- `arwdDxtm` (todos os privilegios) a `anon` e `authenticated` em CADA tabela
-- nova do schema — conferido em `pg_default_acl` da producao:
--   postgres | r | {postgres=arwdDxtm/postgres,anon=arwdDxtm/postgres,
--                   authenticated=arwdDxtm/postgres,service_role=arwdDxtm/postgres}
-- A migration de origem (20260728161423) tentou fechar isso com
-- `REVOKE ALL ... FROM authenticated` + `GRANT SELECT, INSERT`, mas o REVOKE
-- ficou sem efeito pratico: o privilegio voltou com o estado atual da tabela.
-- Por isso o conserto aqui e explicito, privilegio por privilegio, e idempotente
-- (REVOKE de privilegio ausente nao falha).
--
-- Por que estes seis e nao INSERT/SELECT: a trilha de atestacao e append-only.
-- `trg_timeline_attestations_immutable` ja barra UPDATE e DELETE linha a linha,
-- mas TRUNCATE, REFERENCES, TRIGGER e MAINTAIN nao passam por gatilho de linha —
-- so o privilegio pode barra-los. TRUNCATE apagaria a trilha inteira em um
-- comando; TRIGGER permitiria instalar gatilho proprio na trilha alheia;
-- REFERENCES permitiria pendurar a trilha em tabela de terceiro; MAINTAIN
-- permitiria VACUUM/ANALYZE/REINDEX/CLUSTER pela API.
--
-- Fora do escopo de proposito: mudar o `ALTER DEFAULT PRIVILEGES` do schema.
-- Isso decidiria o padrao de todas as tabelas do sistema de uma vez (inclusive
-- as que a interface escreve de verdade) e e decisao de arquitetura.
--
-- ROLLBACK:
--   BEGIN;
--     GRANT UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
--       ON public.timeline_attestations TO authenticated;
--     GRANT ALL ON public.timeline_attestations TO anon;
--   COMMIT;
-- Devolve exatamente o estado medido antes do conserto, sem tocar em INSERT e
-- SELECT, que nunca foram removidos.

BEGIN;

DO $attest$
BEGIN
  IF to_regclass('public.timeline_attestations') IS NULL THEN
    RAISE NOTICE 'timeline_attestations ausente — nada a revogar';
    RETURN;
  END IF;

  EXECUTE 'REVOKE UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN '
       || 'ON public.timeline_attestations FROM authenticated';
  EXECUTE 'REVOKE ALL ON public.timeline_attestations FROM anon';
  EXECUTE 'GRANT SELECT, INSERT ON public.timeline_attestations TO authenticated';
  EXECUTE 'GRANT ALL ON public.timeline_attestations TO service_role';
END
$attest$;

-- Prova local do efeito: falha a propria migration se o estado nao ficou o exigido.
DO $prova$
DECLARE
  v_auth text;
  v_anon text;
BEGIN
  SELECT COALESCE(string_agg(DISTINCT a.privilege_type, ',' ORDER BY a.privilege_type), '')
    INTO v_auth
    FROM pg_class c
    CROSS JOIN LATERAL aclexplode(c.relacl) a
   WHERE c.oid = 'public.timeline_attestations'::regclass
     AND a.grantee = 'authenticated'::regrole;

  SELECT COALESCE(string_agg(DISTINCT a.privilege_type, ','), '')
    INTO v_anon
    FROM pg_class c
    CROSS JOIN LATERAL aclexplode(c.relacl) a
   WHERE c.oid = 'public.timeline_attestations'::regclass
     AND a.grantee = 'anon'::regrole;

  IF v_auth <> 'INSERT,SELECT' THEN
    RAISE EXCEPTION 'authenticated ficou com % (esperado INSERT,SELECT)', v_auth;
  END IF;
  IF v_anon <> '' THEN
    RAISE EXCEPTION 'anon ficou com % (esperado vazio)', v_anon;
  END IF;
END
$prova$;

COMMIT;
