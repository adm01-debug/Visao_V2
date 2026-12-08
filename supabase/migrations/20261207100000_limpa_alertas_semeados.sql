-- Limpeza dos alertas órfãos das câmeras semeadas
--
-- Recuperada em 2026-12-08 do ref arquivado `91d61c225` (PR #396, fechada sem
-- merge): o texto estava só lá, nunca chegou em `main`. Nenhum comando muda.
--
-- Contexto: `20261204200000_limpa_cameras_semeadas.sql` removeu as 47 câmeras
-- duplicadas criadas por `mockData.ts`, mas NÃO foi aplicada pela via de
-- migrations — a limpeza acabou feita à mão e a migration ficou pendente.
-- Por isso `cameras` está com 0 linhas e a migration continua listada como
-- não aplicada em `supabase_migrations.schema_migrations`.
--
-- Efeito reconferido em 2026-12-08 (mesmo recorte):
--   * `alerts` = 24.312 linhas, 100% com `camera_id IS NULL`, 100% com nome
--     de câmera do `mockData.ts`; `cameras` = 0 linhas.
--
-- Efeito medido em 2026-12-07:
--   * 24.312 alertas de produção com `camera_id IS NULL`;
--   * TODOS os 24.312 têm `camera_name` de um dos 8 nomes do `mockData.ts`;
--   * apenas 4 mensagens distintas, cada uma repetida ~6.078 vezes
--     ("Movimento detectado em área restrita fora do horário",
--     "Colaborador sem EPI detectado na área de produção",
--     "Tentativa de acesso não autorizado detectada",
--     "Aglomeração detectada: 4 colaboradores conversando...");
--   * produzia 6.078 alertas para cada um dos 4 tipos — número idêntico é
--     assinatura de dado sintético, não de evento real;
--   * o dono real do sistema (`ti@promobrindes.com.br`) tem 8 alertas.
--
-- Os 8 alertas da conta real e os 8 de `owner_migrated@visao.system` NÃO são
-- tocados: o filtro exige nome de câmera do mock.
--
-- ATENCAO: remoção irreversível de 24.312 linhas. Fica pendente de aprovação
-- explícita do dono antes do merge (regra 8 — deleção de dado).

BEGIN;

CREATE TEMP TABLE alertas_semeados ON COMMIT DROP AS
SELECT id
  FROM public.alerts
 WHERE camera_id IS NULL
   AND camera_name IN (
     'Entrada Principal',
     'Estacionamento',
     'Almoxarifado',
     'Refeitório',
     'Escritório',
     'Corredor Principal',
     'Área de Carga',
     'Linha de Produção 1'
   );

-- Fila do motor de regras referencia alertas; limpa antes dos pais.
DELETE FROM public.rule_alert_queue WHERE alert_id IN (SELECT id FROM alertas_semeados);
DELETE FROM public.rule_action_log  WHERE alert_id IN (SELECT id FROM alertas_semeados);

DELETE FROM public.alerts WHERE id IN (SELECT id FROM alertas_semeados);

COMMIT;

-- ROLLBACK:
-- Irreversivel por DDL: o conteudo removido era inteiramente sintetico (4
-- mensagens fixas repetidas milhares de vezes sobre cameras que nao existem
-- mais). Para reverter, restaure o backup do projeto (Settings > Database >
-- Backups) no ponto anterior a aplicacao. Nao ha script de reversao.