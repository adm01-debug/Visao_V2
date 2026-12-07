-- N-084 (Onda 192) — compartilhamento efemero e assinado de exportacao probatoria.
--
-- Regra que nao pode ser violada (docs/reverse/sim-next-1.26-delta.md:50):
-- "Link de compartilhamento e efemero e assinado; nunca URL publica de balde."
--
-- Por isso o link NAO aponta para um objeto de storage. Ele aponta para a edge
-- `evidence-share`, que:
--   1. recalcula o selo do manifesto no servidor antes de entregar (reusa
--      verifyManifest) — link para prova quebrada e pior que link nenhum;
--   2. aplica marca d'agua nominal (quem recebeu + quando) FORA do manifesto,
--      porque `transformations` entra no `rootHash` e qualquer escrita ali
--      invalidaria o selo (custodyManifest.ts:83-104, 500-503);
--   3. confere assinatura HMAC, expiracao, uso maximo e revogacao.
--
-- O segredo do HMAC nao mora no banco: fica no secret de ambiente da edge
-- (SHARE_LINK_SECRET). O banco guarda apenas o `token_hash` — vazar a tabela
-- nao permite forjar nem reaproveitar link.

BEGIN;

CREATE TABLE IF NOT EXISTS public.evidence_share_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  export_id text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  recipient_label text NOT NULL,
  purpose text,
  expires_at timestamptz NOT NULL,
  max_uses integer NOT NULL DEFAULT 1,
  use_count integer NOT NULL DEFAULT 0,
  revoked_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT evidence_share_links_token_hash_shape CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT evidence_share_links_expiry_future CHECK (expires_at > created_at),
  CONSTRAINT evidence_share_links_max_uses_range CHECK (max_uses BETWEEN 1 AND 100),
  CONSTRAINT evidence_share_links_use_count_range CHECK (use_count >= 0 AND use_count <= max_uses),
  CONSTRAINT evidence_share_links_recipient_not_blank CHECK (
    length(btrim(recipient_label)) BETWEEN 2 AND 120
  )
);

COMMENT ON TABLE public.evidence_share_links IS
  'N-084: links efemeros e assinados para entregar exportacao probatoria a terceiros. Guarda so o hash do token.';

CREATE INDEX IF NOT EXISTS idx_evidence_share_links_user_created
  ON public.evidence_share_links (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_evidence_share_links_export
  ON public.evidence_share_links (export_id);

ALTER TABLE public.evidence_share_links ENABLE ROW LEVEL SECURITY;

-- O dono ve e gerencia os proprios links. Ninguem mais le a tabela: o
-- destinatario consome pela edge, nao por SELECT direto.
DROP POLICY IF EXISTS "Dono le os proprios links" ON public.evidence_share_links;
CREATE POLICY "Dono le os proprios links"
  ON public.evidence_share_links FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Dono cria link das proprias exportacoes" ON public.evidence_share_links;
CREATE POLICY "Dono cria link das proprias exportacoes"
  ON public.evidence_share_links FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.evidence_exports e
      WHERE e.export_id = evidence_share_links.export_id
        AND e.user_id = auth.uid()
    )
  );

-- Revogacao e a unica escrita depois do INSERT: o dono carimba `revoked_at`.
DROP POLICY IF EXISTS "Dono revoga os proprios links" ON public.evidence_share_links;
CREATE POLICY "Dono revoga os proprios links"
  ON public.evidence_share_links FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid() AND revoked_at IS NOT NULL);

GRANT SELECT, INSERT, UPDATE ON public.evidence_share_links TO authenticated;
GRANT ALL ON public.evidence_share_links TO service_role;

-- Consumo do link: unico caminho que incrementa `use_count`. SECURITY DEFINER
-- porque o destinatario nao tem JWT do dono; a autorizacao e o token_hash mais
-- as condicoes de validade, checadas numa unica instrucao atomica.
CREATE OR REPLACE FUNCTION public.consume_evidence_share_link(_token_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_row public.evidence_share_links;
BEGIN
  IF _token_hash IS NULL OR _token_hash !~ '^[0-9a-f]{64}$' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_token');
  END IF;

  -- UPDATE condicional atomico: dois acessos simultaneos no ultimo uso nao
  -- podem ambos passar. Quem perde recebe 'unusable'.
  UPDATE public.evidence_share_links s
     SET use_count = s.use_count + 1,
         last_used_at = now()
   WHERE s.token_hash = _token_hash
     AND s.revoked_at IS NULL
     AND s.expires_at > now()
     AND s.use_count < s.max_uses
  RETURNING s.* INTO v_row;

  IF v_row.id IS NULL THEN
    -- Mensagem generica de proposito: dizer "revogado" ou "expirado" abriria
    -- oraculo para quem estivesse adivinhando tokens.
    RETURN jsonb_build_object('ok', false, 'reason', 'unusable');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'export_id', v_row.export_id,
    'user_id', v_row.user_id,
    'recipient_label', v_row.recipient_label,
    'remaining_uses', v_row.max_uses - v_row.use_count,
    'expires_at', v_row.expires_at
  );
END;
$function$;

COMMENT ON FUNCTION public.consume_evidence_share_link(text) IS
  'N-084: consome 1 uso de um link assinado. Nao revela por que recusou.';

REVOKE ALL ON FUNCTION public.consume_evidence_share_link(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_evidence_share_link(text) TO service_role, authenticated;

COMMIT;

-- ROLLBACK:
-- DROP FUNCTION IF EXISTS public.consume_evidence_share_link(text);
-- DROP TABLE IF EXISTS public.evidence_share_links;