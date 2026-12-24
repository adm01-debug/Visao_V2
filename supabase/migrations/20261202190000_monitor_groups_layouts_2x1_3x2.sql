-- N-030 — layouts de mosaico "Dual (2x1)" e "Six (3x2)".
--
-- `docs/LAYOUTS.md:34-41` e `docs/VIDEO_STREAMING.md:80-89` descrevem os mesmos
-- seis layouts (1x1, 2x1, 2x2, 3x2, 3x3, 4x4) e o CHECK criado em
-- `20260721222153_*.sql:7` só aceita ('1x1','2x2','3x3','4x4','1+5','2+8'):
-- faltavam exatamente `2x1` e `3x2`. Sem esta migration, o front pode oferecer
-- os dois layouts e o INSERT é recusado pelo banco.
--
-- Só ALTERA a restrição: nenhuma linha é lida, escrita ou apagada. O conjunto
-- novo é um SUPERCONJUNTO do antigo, então toda linha existente continua
-- válida e a migration não pode falhar por dado legado.
--
-- RLS, GRANT e `search_path`: nada a fazer. A tabela já tem RLS habilitada e as
-- quatro policies `mg_*` (`20260721222153_*.sql:17-19`), e os GRANTs de
-- `authenticated` e `service_role` seguem como estavam — uma restrição CHECK
-- não participa de nenhum dos três.

BEGIN;

ALTER TABLE public.monitor_groups
  DROP CONSTRAINT IF EXISTS monitor_groups_layout_check;

ALTER TABLE public.monitor_groups
  ADD CONSTRAINT monitor_groups_layout_check
  CHECK (layout IN ('1x1', '2x1', '2x2', '3x2', '3x3', '4x4', '1+5', '2+8'));

COMMENT ON COLUMN public.monitor_groups.layout IS
  'Layout do mosaico. Conjunto fechado, espelhado em src/lib/views/monitorLayouts.ts: 1x1, 2x1, 2x2, 3x2, 3x3, 4x4 (grades) e 1+5, 2+8 (destaque).';

COMMIT;

-- ROLLBACK: volta ao conjunto anterior. Antes de rodar, confira que nenhuma
-- linha usa os dois valores novos, senão o ADD CONSTRAINT falha:
--   select layout, count(*) from public.monitor_groups
--    where layout in ('2x1','3x2') group by 1;
--
-- ALTER TABLE public.monitor_groups DROP CONSTRAINT IF EXISTS monitor_groups_layout_check;
-- ALTER TABLE public.monitor_groups
--   ADD CONSTRAINT monitor_groups_layout_check
--   CHECK (layout IN ('1x1','2x2','3x3','4x4','1+5','2+8'));
