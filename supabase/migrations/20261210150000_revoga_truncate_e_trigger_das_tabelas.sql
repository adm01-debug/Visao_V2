-- Tira das roles da Data API os privilegios de tabela que nenhuma tela usa e que
-- a RLS NAO cobre.
--
-- Medido em 2026-12-10 no projeto pmzxbffnbenkmzpnbehb:
--   * 177 das 180 tabelas de `public` tinham `arwdDxtm` (SELECT, INSERT, UPDATE,
--     DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN) para `authenticated`;
--   * `pg_default_acl` do dono `postgres` em `public` concedia o mesmo `arwdDxtm`
--     a `anon`, `authenticated` e `service_role` em TODA tabela nova;
--   * consequencia: TRUNCATE e TRIGGER nao passam por RLS nem por policy — quem
--     tinha `authenticated` podia truncar tabela de auditoria append-only
--     (collab_governance_audit, evidence_exports, alarm_recurrence_episodes,
--     collab_notification_purge_runs...) e derrubar o historico de prova.
--   * ~15 gates (`db:check:collab-retention`, `db:check:alarm-recurrence`,
--     `db:check:evidence-exports`, `db:check:device-enrollment`,
--     `db:check:collab-silence`, `db:check:timeline-attestation`...) reprovam
--     exatamente por esse conjunto de privilegios.
--
-- Correcao minima e cirurgica: revoga SO `TRUNCATE`, `TRIGGER`, `REFERENCES` e
-- `MAINTAIN` de `anon` e `authenticated`, nas tabelas existentes e no default,
-- para a proxima tabela nao nascer com o buraco. `SELECT`, `INSERT`, `UPDATE` e
-- `DELETE` ficam exatamente como estao: sao eles que a UI usa sob RLS, e mexer
-- neles quebraria as telas.
--
-- Escopo: schema `public` do dono `postgres` (as tabelas das extensoes, dono
-- `supabase_admin`, nao sao tocadas). Tabelas futuras criadas por `postgres` ja
-- nascem sem esses quatro privilegios.
--
-- Idempotente: REVOKE de privilegio ja ausente nao falha.
--
-- ROLLBACK:
--   begin;
--   grant truncate, trigger, references, maintain on all tables in schema public to authenticated;
--   alter default privileges for role postgres in schema public
--     grant truncate, trigger, references, maintain on tables to authenticated;
--   commit;

BEGIN;

REVOKE TRUNCATE, TRIGGER, REFERENCES ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE TRUNCATE, TRIGGER, REFERENCES ON TABLES FROM anon, authenticated;

-- MAINTAIN so existe a partir do Postgres 17 (producao roda 17.6; os bancos de
-- teste/CI podem estar em 15/16, onde o privilegio nem existe).
DO $manutencao$
BEGIN
  IF current_setting('server_version_num')::int >= 170000 THEN
    EXECUTE 'REVOKE MAINTAIN ON ALL TABLES IN SCHEMA public FROM anon, authenticated';
    EXECUTE $sql$ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
      REVOKE MAINTAIN ON TABLES FROM anon, authenticated$sql$;
  END IF;
END;
$manutencao$;

COMMIT;
