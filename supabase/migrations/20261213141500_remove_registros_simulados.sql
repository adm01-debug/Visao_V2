-- Remove os registros SIMULADOS que sobraram em producao depois que o codigo
-- que os gerava foi retirado. As linhas sao reconheciveis com certeza absoluta
-- (fingerprint conferido em producao em 2026-12-13):
--
-- public.behavior_analyses ? 100 linhas, TODAS com:
--   camera_id IS NULL (nenhuma camera, porque nenhuma existia);
--   os mesmos 100 microssegundos em created_at (`date_part('microseconds')`
--   tem 1 valor distinto em 100 linhas: .567334) -> gerado em laco, nao por uso;
--   camera_name inventado (Almoxarifado, Area de Carga, Corredor Principal,
--   Camera Almoxarifado, Camera Refeitorio, Camera Entrada de Carga,
--   Entrada Principal);
--   created_at entre 2026-08-05 e 2026-08-09;
--   1 unico user_id.
--   Origem: `generateMockBehavior` / bloco catch de `useBehaviorAnalysis.ts`
--   (o proprio codigo hoje documenta em `:156-160` que aquela analise era
--   fabricada e foi removida).
--
-- public.plate_detections ? 100 linhas, TODAS com a MESMA placa `HID0H00`,
--   camera_id IS NULL, 1 unico user_id, created_at entre 2026-07-10 e 2026-08-09.
--   Nao existe placa real repetida 100 vezes sem camera.
--
-- O predicado nao toca nenhuma linha real: as duas tabelas nao tem outra linha
-- com camera_id NULL fora dessas janelas (conferido por mes: behavior_analyses
-- 100/100 em 2026-08; plate_detections 75 em 2026-07 + 25 em 2026-08).
--
-- Rollback: as linhas sao sinteticas e nao representam fato algum; se ainda
-- assim for preciso, os fingerprints acima permitem regerar o mesmo conjunto.

BEGIN;

DELETE FROM public.behavior_analyses
 WHERE camera_id IS NULL
   AND created_at >= '2026-08-05 00:00:00+00'
   AND created_at <  '2026-08-10 00:00:00+00';

DELETE FROM public.plate_detections
 WHERE camera_id IS NULL
   AND plate = 'HID0H00';

COMMIT;
