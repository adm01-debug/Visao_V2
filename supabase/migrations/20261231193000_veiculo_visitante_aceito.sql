-- Cadastro de veículo como "Visitante" sempre falhava: as telas gravam list_type = 'visitor'
-- (src/lib/schemas.ts, VehicleFormDialog e PlateRegistrationForm) e o CHECK de 20260712214013 só
-- aceitava whitelist, blacklist, vip e suspect. Aqui o valor entra na lista; nenhum sai.
--
-- A volta exige zero veículos 'visitor'; senão, reclassificar antes.
-- ROLLBACK:
--   ALTER TABLE public.registered_plates DROP CONSTRAINT IF EXISTS plates_list_type_valid;
--   ALTER TABLE public.registered_plates ADD CONSTRAINT plates_list_type_valid
--     CHECK (list_type IN ('whitelist', 'blacklist', 'vip', 'suspect'));

BEGIN;

ALTER TABLE public.registered_plates DROP CONSTRAINT IF EXISTS plates_list_type_valid;
ALTER TABLE public.registered_plates ADD CONSTRAINT plates_list_type_valid
  CHECK (list_type IN ('whitelist', 'blacklist', 'vip', 'suspect', 'visitor'));

COMMIT;
