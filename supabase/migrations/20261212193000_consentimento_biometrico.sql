-- =============================================================================
-- N-170 - Consentimento biometrico (LGPD art. 11, dado sensivel)
-- =============================================================================
-- O cadastro de pessoa em `src/components/people/PersonFormDialog.tsx` gera
-- `face_encoding` (template biometrico) e exige foto com rosto, mas nao existe
-- nenhum registro de consentimento: `information_schema` em producao
-- (2026-12-12) devolve zero colunas com `consent`/`lgpd` em public, e
-- `registered_persons` tem 12 linhas, nenhuma com `face_encoding`.
--
-- Aqui nasce o registro:
--   * tres colunas de estado em `registered_persons` (quando consentiu, qual
--     versao do termo, quando revogou) - o formulario grava no mesmo INSERT/
--     UPDATE que cria a pessoa, sem segundo round-trip;
--   * `biometric_consent_events`, trilha append-only alimentada por gatilho,
--     porque a LGPD exige rastreabilidade do consentimento e da revogacao
--     (art. 8 par. 5 e art. 37).
--
-- Revogar consentimento tambem apaga o template biometrico: o app faz isso no
-- update (`useBiometricConsent.revoke`), e o gatilho garante que o evento
-- 'revoked' seja registrado mesmo se a linha vier de outro caminho.
--
-- ROLLBACK: DROP TABLE public.biometric_consent_events; DROP FUNCTION
-- public.biometric_consent_events_append_only(); DROP FUNCTION
-- public.record_biometric_consent_event(); ALTER TABLE public.registered_persons
-- DROP COLUMN biometric_consent_at, DROP COLUMN biometric_consent_term_version,
-- DROP COLUMN biometric_consent_revoked_at;

BEGIN;

ALTER TABLE public.registered_persons
  ADD COLUMN IF NOT EXISTS biometric_consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS biometric_consent_term_version text,
  ADD COLUMN IF NOT EXISTS biometric_consent_revoked_at timestamptz;

COMMENT ON COLUMN public.registered_persons.biometric_consent_at IS
  'N-170: instante em que o titular consentiu com a coleta do template biometrico.';
COMMENT ON COLUMN public.registered_persons.biometric_consent_term_version IS
  'N-170: versao do termo aceita (BIOMETRIC_CONSENT_VERSION no app).';
COMMENT ON COLUMN public.registered_persons.biometric_consent_revoked_at IS
  'N-170: instante da revogacao; o template biometrico e apagado junto.';

CREATE TABLE IF NOT EXISTS public.biometric_consent_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES public.registered_persons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  event text NOT NULL CHECK (event IN ('granted', 'revoked')),
  term_version text,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.biometric_consent_events IS
  'N-170: trilha append-only de consentimento/revogacao biometrica (LGPD art. 8 e 37).';

CREATE INDEX IF NOT EXISTS biometric_consent_events_person_idx
  ON public.biometric_consent_events (person_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS biometric_consent_events_user_idx
  ON public.biometric_consent_events (user_id, occurred_at DESC);

-- Trilha append-only: nem UPDATE nem DELETE, so INSERT. A excecao e o DELETE em
-- cascata quando a propria pessoa deixou de existir (exclusao de cadastro, que
-- a LGPD exige): ai a trilha vai junto, senao apagar uma pessoa falharia.
-- SECURITY DEFINER porque a checagem do pai precisa ignorar RLS.
CREATE OR REPLACE FUNCTION public.biometric_consent_events_append_only()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'DELETE'
     AND NOT EXISTS (
       SELECT 1 FROM public.registered_persons p WHERE p.id = OLD.person_id
     ) THEN
    RETURN OLD;
  END IF;

  RAISE EXCEPTION 'biometric_consent_events e append-only (operacao: %)', TG_OP
    USING ERRCODE = 'check_violation';
END;
$function$;

DROP TRIGGER IF EXISTS biometric_consent_events_append_only_trg ON public.biometric_consent_events;
CREATE TRIGGER biometric_consent_events_append_only_trg
  BEFORE UPDATE OR DELETE ON public.biometric_consent_events
  FOR EACH ROW EXECUTE FUNCTION public.biometric_consent_events_append_only();

-- Gatilho que traduz mudanca de estado em evento. SECURITY DEFINER porque a
-- trilha nao aceita INSERT direto de `authenticated` (ver policies abaixo).
CREATE OR REPLACE FUNCTION public.record_biometric_consent_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.biometric_consent_at IS NOT NULL THEN
      INSERT INTO public.biometric_consent_events
        (person_id, user_id, event, term_version, occurred_at)
      VALUES (NEW.id, NEW.user_id, 'granted', NEW.biometric_consent_term_version,
              NEW.biometric_consent_at);
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE: concedido agora?
  IF NEW.biometric_consent_at IS NOT NULL
     AND (OLD.biometric_consent_at IS NULL
          OR NEW.biometric_consent_at IS DISTINCT FROM OLD.biometric_consent_at) THEN
    INSERT INTO public.biometric_consent_events
      (person_id, user_id, event, term_version, occurred_at)
    VALUES (NEW.id, NEW.user_id, 'granted', NEW.biometric_consent_term_version,
            NEW.biometric_consent_at);
  END IF;

  -- UPDATE: revogado agora?
  IF NEW.biometric_consent_revoked_at IS NOT NULL
     AND (OLD.biometric_consent_revoked_at IS NULL
          OR NEW.biometric_consent_revoked_at IS DISTINCT FROM OLD.biometric_consent_revoked_at) THEN
    INSERT INTO public.biometric_consent_events
      (person_id, user_id, event, term_version, occurred_at)
    VALUES (NEW.id, NEW.user_id, 'revoked', OLD.biometric_consent_term_version,
            NEW.biometric_consent_revoked_at);
  END IF;

  RETURN NEW;
END;
$function$;

-- Um unico gatilho para INSERT e UPDATE: `UPDATE OF` nao pode ser combinado com
-- INSERT no mesmo CREATE TRIGGER, e a funcao ja decide pelo diff de OLD/NEW.
DROP TRIGGER IF EXISTS record_biometric_consent_event_trg ON public.registered_persons;
CREATE TRIGGER record_biometric_consent_event_trg
  AFTER INSERT OR UPDATE
  ON public.registered_persons
  FOR EACH ROW EXECUTE FUNCTION public.record_biometric_consent_event();

-- ---------------------------------------------------------------------------
-- GRANT + RLS
-- ---------------------------------------------------------------------------
REVOKE ALL ON public.biometric_consent_events FROM anon, authenticated;
GRANT SELECT, INSERT ON public.biometric_consent_events TO authenticated;
GRANT ALL ON public.biometric_consent_events TO service_role;

-- Sem FORCE: o gatilho SECURITY DEFINER roda como owner e precisa gravar sempre,
-- inclusive quando o pedido vem de service_role (onde auth.uid() e nulo).
ALTER TABLE public.biometric_consent_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS biometric_consent_events_select_own ON public.biometric_consent_events;
CREATE POLICY biometric_consent_events_select_own ON public.biometric_consent_events
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- INSERT direto existe so para o gatilho SECURITY DEFINER rodar no caminho do
-- app; a policy exige que a linha seja do proprio usuario.
DROP POLICY IF EXISTS biometric_consent_events_insert_own ON public.biometric_consent_events;
CREATE POLICY biometric_consent_events_insert_own ON public.biometric_consent_events
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

REVOKE ALL ON FUNCTION public.biometric_consent_events_append_only() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_biometric_consent_event() FROM PUBLIC, anon, authenticated;

COMMIT;