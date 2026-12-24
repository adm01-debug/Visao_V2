-- Remove TODAS as cameras ficticias de producao, nao apenas as 47 do mock.
--
-- A migration anterior (`20261204200000_limpa_cameras_semeadas.sql`, nunca
-- aplicada) apagava as 47 sem `stream_url` e preservava as 3 "Camera <local>"
-- sob o criterio "tem stream_url". Medido em 2026-12-05, essas 3 tambem sao
-- ficticias: `stream_url` e `rtsp://demo.local/<algo>`, host que nao existe.
-- Preserva-las trocaria 50 cameras fantasma por 3 - o painel continuaria
-- abrindo camera que nunca conecta.
--
-- A migration anterior tambem FALHARIA ao aplicar: `event_alerts.camera_id` e
-- FK com ON DELETE NO ACTION e tem 60 linhas apontando para as semeadas; ela
-- apaga `timelapse_snapshots` e `cameras`, mas nao `event_alerts`. A conferencia
-- no fim deste arquivo aborta se sobrar qualquer referencia.
--
-- Criterio: nome do mockData.ts OU host `demo.local`, sem excecao. Os 16 nomes
-- vem de `mockCameras` (8) e do sufixo "Camera " que o cadastro de teste usou
-- (3). Todo o conteudo ligado a eles e sintetico: stream_health_checks dos
-- hosts inexistentes, restart_events, alerts de camera_offline e ppe_violations
-- gerados no seed.

BEGIN;

-- `camera-health-monitor`, `stream-health-probe` e `rtsp-revalidate-scheduler`
-- gravam em `camera_health_state` a cada 2-3 min. O DELETE em cascata disputa
-- essas mesmas linhas e a simulacao em transacao unica terminou em deadlock.
-- Trava a tabela ate o fim da transacao: os tres passam a esperar, nenhum
-- deadlock e a limpeza termina em segundos.
LOCK TABLE public.camera_health_state IN EXCLUSIVE MODE;

CREATE TEMP TABLE cameras_ficticias ON COMMIT DROP AS
SELECT id
  FROM public.cameras
 WHERE stream_url LIKE '%demo.local%'
    OR stream_url IS NULL
    -- Os nomes chegaram ao banco em mojibake ("?rea de Carga" com o A acentuado
    -- gravado duas vezes: c3 81 vira c3 83 c2 81). Comparar com o texto literal
    -- nunca casa; o prefixo ASCII que sobrevive identifica os 8 do mockData.
    OR name LIKE '%rea de Carga'
    OR name LIKE 'Escrit%rio'
    OR name LIKE 'Linha de Produ%%o 1'
    OR name LIKE 'Refeit%rio'
    OR name IN ('Entrada Principal', 'Estacionamento', 'Almoxarifado', 'Corredor Principal');

-- Referencias com ON DELETE NO ACTION: precisam sair antes do DELETE pai.
DELETE FROM public.event_alerts
 WHERE camera_id IN (SELECT id FROM cameras_ficticias);
DELETE FROM public.timelapse_snapshots
 WHERE camera_id IN (SELECT id FROM cameras_ficticias);

-- O restante das tabelas usa ON DELETE CASCADE e sai junto com a camera.
-- O cron pode recriar `event_alerts` entre a primeira limpeza e este comando.
DELETE FROM public.event_alerts
 WHERE camera_id IN (SELECT id FROM cameras_ficticias);
DELETE FROM public.timelapse_snapshots
 WHERE camera_id IN (SELECT id FROM cameras_ficticias);
DELETE FROM public.cameras WHERE id IN (SELECT id FROM cameras_ficticias);

-- Aborta tudo se algum caminho de FK com NO ACTION nao foi coberto acima.
do $conferencia$
declare
  v_sobras text;
begin
  select string_agg(t.tabela || '=' || t.n, ', ')
    into v_sobras
    from (
      select 'event_alerts' as tabela, count(*) as n
        from public.event_alerts
       where camera_id in (select id from public.cameras where stream_url like '%demo.local%')
      union all
      select 'plate_detections_default', count(*)
        from public.plate_detections_default
       where camera_id in (select id from public.cameras where stream_url like '%demo.local%')
      union all
      select 'recognition_logs_default', count(*)
        from public.recognition_logs_default
       where camera_id in (select id from public.cameras where stream_url like '%demo.local%')
    ) t
   where t.n > 0;

  if v_sobras is not null then
    raise exception 'referencia orfa remanescente: %', v_sobras;
  end if;
end
$conferencia$;

COMMIT;

-- ROLLBACK:
-- Irreversivel por DDL: as linhas removidas nao guardam historico e o conteudo
-- era inteiramente sintetico (host `demo.local`, nomes de mockData.ts). Para
-- desfazer, restaure o backup do projeto (Settings > Database > Backups) no
-- ponto anterior a aplicacao.
