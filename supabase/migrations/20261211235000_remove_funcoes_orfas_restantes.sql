-- Remove as três funções de `public` que ficaram sem nenhum consumidor depois
-- da auditoria de 2026-12-11 (mesma varredura da PR #502, corrigida aqui).
--
-- A PR #502 propunha remover quatro. `tick_timelapse_capture()` FICA: ela está
-- agendada em cron (jobid 173 `tick-timelapse-capture-mark`, `* * * * *`,
-- active=t, executando com sucesso). A justificativa daquela PR ("o cron atual
-- chama a edge via net.http_post") descreve o job 142 (`timelapse-capture-tick`)
-- e ignora o 173 — o DROP derrubaria a marcação de captura a cada minuto.
--
-- As três abaixo foram conferidas em produção (2026-12-11) com:
--   - cron.job: nenhuma referência;
--   - pg_trigger.tgfoid, pg_policies, pg_views, pg_constraint e pg_attrdef:
--     nenhuma referência;
--   - pg_get_functiondef de todas as funções de public: nenhum chamador;
--   - grep em src/ e supabase/functions/: nenhum `.rpc()`.
--
-- generate_ingest_stream_key(): gerava chave de ingestão no servidor. O app
-- gera a chave com CSPRNG no cliente e grava direto em
-- camera_ingest_endpoints (src/hooks/useCameraIngest.ts:20-25).
-- point_triggers_motion(): a regra de máscara foi espelhada em
-- src/lib/motionMaskRedaction.ts e em supabase/functions/process-frame/index.ts:64.
-- fix_cron_jobs_to_correct_project(): remediação pontual da migração do projeto
-- Lovable antigo (xlzmclcjdncjfdrjxclt -> pmzxbffnbenkmzpnbehb). A função ainda
-- embute um JWT anon em texto claro no corpo — outro motivo para não manter.
--
-- ROLLBACK: recriar a partir de 20260726200504 (generate_ingest_stream_key),
-- 20260721224716 (point_triggers_motion) e da migration que criou
-- fix_cron_jobs_to_correct_project.

BEGIN;

DROP FUNCTION IF EXISTS public.generate_ingest_stream_key();
DROP FUNCTION IF EXISTS public.point_triggers_motion(uuid, numeric, numeric);
DROP FUNCTION IF EXISTS public.fix_cron_jobs_to_correct_project(text);

COMMIT;

-- rollback:
-- recriar as três funções a partir das migrations de origem citadas acima.