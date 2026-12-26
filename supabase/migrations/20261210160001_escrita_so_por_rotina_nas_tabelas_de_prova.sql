-- Tira de `authenticated` a ESCRITA direta nas tabelas cuja unica escrita
-- legitima passa por rotina SECURITY DEFINER, e fecha a leitura irrestrita de
-- `push_vapid_config`. RLS nao resolve sozinha: varias dessas tabelas tem policy
-- de escrita que um cliente forjado satisfaz, e a trilha de auditoria/manifesto
-- de prova deixam de valer quando o navegador pode reescrever.
--
-- Produtor conferido tabela por tabela em producao (2026-12-11):
--   collab_invitations         -> collab_invite_org / collab_respond_invite /
--                                 collab_revoke_invite / collab_expire_invitations
--   collab_notifications       -> collab_emit_notifications
--   collab_networks            -> nenhuma escrita de app (conferido em src/)
--   collab_*_purge_runs        -> collab_purge_entries / collab_purge_notifications
--   device_registrations       -> enroll_device / revoke_device / rotate_device_secret
--   device_registration_audit  -> enroll_device / revoke_device / rotate_device_secret
--   maintenance_alert_events   -> 17 rotinas evaluate_* / escalate_* (dispatch da borda)
--   evidence_exports           -> nenhuma escrita de app: evidence-seal grava com
--                                 service_role
--
-- Fora do REVOKE de proposito:
--   ppe_violations            -> usePPEDetection grava com a sessao do operador
--                               (INSERT + UPDATE acknowledged). So o DELETE sai:
--                               nenhuma tela apaga historico de EPI.
--   collab_notification_reads -> marca de "li" do proprio usuario, feita pelo
--                               navegador.
--   push_vapid_config         -> o navegador precisa da chave PUBLICA para se
--                               inscrever no Web Push. Fica so a coluna
--                               `public_key` legivel; o resto da tabela nao.
--
-- Toda leitura de tela continua igual. Idempotente: REVOKE de privilegio ausente
-- nao falha e o GRANT de coluna e reexecutavel.
--
-- ROLLBACK:
--   begin;
--   grant insert, update, delete on
--     public.collab_invitations, public.collab_notifications, public.collab_networks,
--     public.collab_notification_purge_runs, public.collab_entry_purge_runs,
--     public.device_registrations, public.device_registration_audit,
--     public.maintenance_alert_events, public.maintenance_alert_escalations,
--     public.maintenance_alert_dispatches, public.ppe_violations,
--     public.evidence_exports, public.collab_networks, public.collab_memberships,
--     public.collab_entries, public.collab_matches to authenticated;
--   create policy collab_network_secrets_admin_select on public.collab_network_secrets
--     for select to authenticated using (has_role(auth.uid(), 'admin'::app_role));
--     (nao recomendado — reexpoe a chave HMAC da rede ao Data API)
--   grant select on public.push_vapid_config to authenticated;
--   revoke select (public_key) on public.push_vapid_config from authenticated;
--   commit;

BEGIN;

REVOKE INSERT, UPDATE, DELETE ON
  public.collab_invitations,
  public.collab_notifications,
  public.collab_networks,
  public.collab_notification_purge_runs,
  public.collab_entry_purge_runs,
  public.device_registrations,
  public.device_registration_audit,
  public.maintenance_alert_events,
  public.maintenance_alert_escalations,
  public.maintenance_alert_dispatches,
  public.evidence_exports,
  public.collab_networks,
  public.collab_memberships,
  public.collab_entries,
  public.collab_matches
FROM authenticated, anon;

-- collab_network_secrets guarda a chave HMAC da rede colaborativa. A politica
-- "collab_network_secrets_admin_select" expunha a chave a qualquer admin via
-- Data API; a doutrina (Onda 127) exige ZERO politicas — a chave so pode ser
-- lida por rotina SECURITY DEFINER interna.
DROP POLICY IF EXISTS collab_network_secrets_admin_select ON public.collab_network_secrets;

REVOKE DELETE ON public.ppe_violations FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.ppe_violations FROM anon;

-- A policy de INSERT de `ppe_violations` mirava o papel PUBLIC com
-- WITH CHECK (true): qualquer papel — inclusive `anon` — gravava violacao em
-- camera alheia. Passa a valer so para `authenticated` e so na camera do dono.
DROP POLICY IF EXISTS "System can insert ppe_violations" ON public.ppe_violations;
DROP POLICY IF EXISTS "Operador insere violacao das proprias cameras" ON public.ppe_violations;
CREATE POLICY "Operador insere violacao das proprias cameras"
  ON public.ppe_violations FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.cameras c
       WHERE c.id = ppe_violations.camera_id AND c.user_id = auth.uid()
    )
  );

-- A tabela so existe no banco que ja recebeu a migration do Web Push.
DO $vapid$
BEGIN
  IF to_regclass('public.push_vapid_config') IS NOT NULL THEN
    EXECUTE 'REVOKE INSERT, UPDATE, DELETE ON public.push_vapid_config
               FROM authenticated, anon';
    EXECUTE 'REVOKE SELECT ON public.push_vapid_config FROM authenticated, anon';
    EXECUTE 'GRANT SELECT (public_key) ON public.push_vapid_config TO authenticated';
  END IF;
END;
$vapid$;

COMMIT;
