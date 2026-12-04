-- Limpeza das cameras semeadas por mockData.ts
--
-- Contexto: ate recentemente `useCameras.ts` / `useAlerts.ts` inseriam
-- `mockCameras` / `mockAlerts` nas tabelas REAIS sempre que o usuario nao
-- tinha linhas. O codigo foi removido, mas as linhas ficaram: producao tem
-- 50 cameras, das quais 47 sao duplicatas dos 8 nomes do mockData.ts
-- (Entrada Principal, Estacionamento, Almoxarifado, Refeitorio, Escritorio,
-- Corredor Principal, Area de Carga, Linha de Producao 1), sem stream_url.
--
-- Efeito medido em 2026-12-04:
--   * 7.879 de 8.380 alertas das ultimas 24h (94%) eram `camera_offline`
--     dessas cameras fantasma — o mesmo nome com 5 ou 6 duplicatas gerando
--     um alerta cada a cada ciclo de 3 min do camera-health-monitor;
--   * 255.022 linhas dependentes (stream_health_checks, alerts, event_alerts,
--     zones, plate_detections, recognition_logs, ...);
--   * o painel mostrava 50 cameras quando existem 3 cadastros reais.
--
-- Criterio de remocao: tem nome do mock E nao tem stream_url. As 3 cameras
-- "Camera <local>" criadas pelo usuario em 2026-08-09 tem stream_url e ficam.
--
-- ATENCAO: remove as 32 zonas que estavam penduradas em "Almoxarifado" e
-- "Area de Carga" (todas criadas em 2026-08-09 sobre cameras semeadas, logo
-- sem camera real por tras). Nenhuma camera com stream real perde dado.

BEGIN;

CREATE TEMP TABLE cameras_semeadas AS
SELECT id
  FROM public.cameras
 WHERE stream_url IS NULL
   AND name IN (
     'Entrada Principal',
     'Estacionamento',
     'Almoxarifado',
     'Refeitório',
     'Escritório',
     'Corredor Principal',
     'Área de Carga',
     'Linha de Produção 1'
   );

-- Cadeia de snapshots mensais usa FK sem ON DELETE: limpa antes dos pais.
DELETE FROM public.timelapse_snapshots WHERE camera_id IN (SELECT id FROM cameras_semeadas);

DELETE FROM public.cameras WHERE id IN (SELECT id FROM cameras_semeadas);

COMMIT;

-- ROLLBACK:
-- Irreversivel por DDL: as linhas removidas nao guardam historico. Para
-- desfazer, restaure o backup do projeto (Settings > Database > Backups) no
-- ponto anterior a aplicacao desta migration. Nao existe script de reversao
-- porque repor as cameras exigiria repor os 255.022 registros dependentes,
-- cujo conteudo era inteiramente sintetico.
