-- E163 — o gatilho do atestado tem de recusar antes de derrubar nada.
-- Executado em transacao REVERTIDA (BEGIN ... ROLLBACK).
--
-- Por que exercitar: a migration troca o corpo de enforce_timeline_attestation()
-- inteiro. Migration que aplica sem erro nao prova que as recusas antigas
-- continuaram de pe — documento errado aceito pelo gatilho entra no historico.
--
-- 1. documento que nao e objeto -> documento_invalido
-- 2. formato desconhecido       -> formato_desconhecido
-- 3. documento ausente          -> documento_ausente

BEGIN;

DO $guards$
DECLARE
  v_msg text;
  v_ok  boolean;
BEGIN
  -- 1. nao e objeto JSON (array)
  v_ok := false;
  BEGIN
    INSERT INTO public.timeline_attestations (document, root_hash)
    VALUES ('[]'::jsonb, 'hash-qualquer');
  EXCEPTION WHEN others THEN
    v_msg := SQLERRM;
    v_ok  := v_msg LIKE 'documento_invalido:%';
    IF NOT v_ok THEN RAISE EXCEPTION 'FALHA 1: esperava documento_invalido, veio: %', v_msg; END IF;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHA 1b: documento que nao e objeto foi aceito'; END IF;

  -- 2. objeto, mas de outro formato
  v_ok := false;
  BEGIN
    INSERT INTO public.timeline_attestations (document, root_hash)
    VALUES ('{"format":"outro.formato","rootHash":"hash-qualquer"}'::jsonb, 'hash-qualquer');
  EXCEPTION WHEN others THEN
    v_msg := SQLERRM;
    v_ok  := v_msg LIKE 'formato_desconhecido:%';
    IF NOT v_ok THEN RAISE EXCEPTION 'FALHA 2: esperava formato_desconhecido, veio: %', v_msg; END IF;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHA 2b: formato desconhecido foi aceito'; END IF;

  -- 3. sem documento
  v_ok := false;
  BEGIN
    INSERT INTO public.timeline_attestations (document, root_hash)
    VALUES (NULL, 'hash-qualquer');
  EXCEPTION WHEN others THEN
    v_msg := SQLERRM;
    v_ok  := v_msg LIKE 'documento_ausente:%';
    IF NOT v_ok THEN RAISE EXCEPTION 'FALHA 3: esperava documento_ausente, veio: %', v_msg; END IF;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHA 3b: documento nulo foi aceito'; END IF;

  RAISE NOTICE 'OK: as tres recusas de documento continuam de pe';
END
$guards$;

ROLLBACK;
