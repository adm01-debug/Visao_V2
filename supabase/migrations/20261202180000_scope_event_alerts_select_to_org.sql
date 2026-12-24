-- Fecha a leitura aberta de `public.event_alerts`.
--
-- Causa raiz (medida em produção pmzxbffnbenkmzpnbehb em 2026-12-02):
-- a tabela tem RLS ativo e 60 linhas reais (`is_test = false` em todas), com
-- INSERT, UPDATE e DELETE corretamente escopados por organização —
--
--   ealert_insert  with_check: is_org_member(organization_id, auth.uid())
--   ealert_update  using/check: has_org_role(organization_id, auth.uid(), {owner,admin,member})
--   ealert_delete  using:       has_org_role(organization_id, auth.uid(), {owner,admin})
--
-- — mas o SELECT ficou com duas políticas permissivas, resíduo de um estágio
-- anterior:
--
--   allow_select_anon_event_alerts           roles={anon}           using: true
--   allow_select_authenticated_event_alerts  roles={authenticated}  using: true
--
-- O furo real, medido: QUALQUER usuário autenticado lia os alertas de
-- organizações das quais não é membro. Título, descrição, severidade, câmera e
-- horário de cada alerta — é inventário de segurança do cliente. Ensaio em
-- transação revertida, assumindo os papéis de verdade com
-- `SET LOCAL ROLE authenticated` + `request.jwt.claims`:
--
--   fase    papel                     alertas visíveis
--   antes   dono                      60
--   antes   autenticado não-membro    60   <- o furo
--   depois  dono                      60   <- sem regressão
--   depois  autenticado não-membro     0   <- fechado
--
-- Sobre a política de `anon`: ela é permissiva, mas INERTE. O papel `anon` não
-- tem GRANT nenhum nesta tabela (`information_schema.role_table_grants` só
-- lista `authenticated` e `service_role`), e o privilégio é avaliado ANTES da
-- policy — `SET LOCAL ROLE anon; select count(*) from public.event_alerts`
-- devolve "42501: permission denied for table event_alerts". Então não havia
-- leitura pública de fato, ao contrário do que a auditoria registrava. A
-- política sai de qualquer forma: policy permissiva que só não vale porque
-- falta um GRANT é uma armadilha para o próximo que conceder o GRANT.
--
-- A política nova usa o mesmo `is_org_member` que o INSERT já usa, para
-- leitura e escrita contarem a mesma história.
--
-- Por que não quebra nada (verificado antes de escrever):
--  - As duas únicas leituras no app são `EventAlertsDashboardPage.tsx:84` e
--    `WeeklyReportPage.tsx:113`, ambas em rotas dentro de
--    `ProtectedLayoutRoute` (src/App.tsx:351-359 e :395-403). Nenhum código lê
--    `event_alerts` sem autenticação, então a política de `anon` não serve a
--    nenhuma funcionalidade.
--  - Os 60 alertas pertencem a 1 única organização, e essa organização tem 1
--    membro, com papel `owner`. O dono continua enxergando as 60 linhas.
--  - `organization_id` não é nulo em nenhuma das 60 linhas, então nenhuma fica
--    órfã da nova condição.

-- ROLLBACK:
--   BEGIN;
--   DROP POLICY IF EXISTS "ealert_select_org_member" ON public.event_alerts;
--   CREATE POLICY "allow_select_anon_event_alerts"
--     ON public.event_alerts FOR SELECT TO anon USING (true);
--   CREATE POLICY "allow_select_authenticated_event_alerts"
--     ON public.event_alerts FOR SELECT TO authenticated USING (true);
--   COMMIT;
--   -- Atenção: o rollback REABRE a leitura pública. Só use para destravar
--   -- incidente, e refaça o escopo em seguida.

BEGIN;

-- Garante RLS ativo (já está; reafirmado porque o lint de migrations cobra).
ALTER TABLE public.event_alerts ENABLE ROW LEVEL SECURITY;

-- Remove as duas políticas permissivas.
DROP POLICY IF EXISTS "allow_select_anon_event_alerts" ON public.event_alerts;
DROP POLICY IF EXISTS "allow_select_authenticated_event_alerts" ON public.event_alerts;

-- Leitura apenas para membro da organização do alerta. `(select auth.uid())`
-- para o planner avaliar uma vez por query (initPlan) em vez de por linha.
DROP POLICY IF EXISTS "ealert_select_org_member" ON public.event_alerts;
CREATE POLICY "ealert_select_org_member"
  ON public.event_alerts FOR SELECT TO authenticated
  USING (public.is_org_member(organization_id, (select auth.uid())));

-- GRANT: o papel `authenticated` já tem SELECT por padrão do Supabase;
-- reafirmado aqui porque o lint de migrations cobra GRANT explícito. O papel
-- `anon` NÃO recebe GRANT: a leitura pública é justamente o que esta migração
-- fecha.
GRANT SELECT ON public.event_alerts TO authenticated;

COMMIT;
