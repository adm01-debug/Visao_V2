-- Limpeza dos alertas órfãos das câmeras semeadas
--
-- Procedência: recuperada em 2026-12-08 do ref arquivado `91d61c225` (PR #396, fechada
-- sem merge). O texto estava só lá e nunca chegou à `main` por esse caminho;
-- `git diff origin/main...origin/claude/chore-migrations-perdidas-261208-0920` reconfirma
-- que os dois arquivos trazidos aqui são os mesmos. Nenhum comando mudou.
--
-- Contexto: `20261204200000_limpa_cameras_semeadas.sql` removeu as 47 câmeras
-- duplicadas criadas por `mockData.ts`, mas NÃO foi aplicada pela via de
-- migrations — a limpeza acabou feita à mão e a migration ficou pendente.
-- Por isso `cameras` está com 0 linhas e a migration continua listada como
-- não aplicada em `supabase_migrations.schema_migrations`.
--
-- Efeito medido em 2026-12-07:
--   * 24.312 alertas de produção com `camera_id IS NULL`;
--   * TODOS os 24.312 têm `camera_name` de um dos 8 nomes do `mockData.ts`;
--   * apenas 4 mensagens distintas, cada uma repetida ~6.078 vezes
--     ("Movimento detectado em área restrita fora do horário",
--     "Colaborador sem EPI detectado na área de produção",
--     "Tentativa de acesso não autorizado detectada",
--     "Aglomeração detectada: 4 colaboradores conversando...");
--   * 24.296 pertencem ao usuário de teste `e2e@visao.test`; os 16 restantes
--     se dividem em duas contas (8 + 8) e têm exatamente as mesmas 4 mensagens,
--     os mesmos nomes de câmera e o mesmo padrão de repetição — são semeados
--     de outra conta, não eventos reais.
--
-- Portanto esta migration ZERA `public.alerts`. Medido em produção, não
-- estimado: sobram 0 linhas. O sistema não tem câmera real conectada, logo
-- não existe alerta real a preservar; manter os 24.312 só soterra o painel.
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