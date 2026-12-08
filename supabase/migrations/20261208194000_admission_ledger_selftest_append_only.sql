-- =============================================================================
-- N-450 - Autoteste do livro de admissao reprovava a propria invariante
-- =============================================================================
-- `public.admission_ledger_selftest()` declara duas fronteiras append-only
-- ("append-only: UPDATE bloqueado" e "append-only: DELETE bloqueado") e mede o
-- resultado com `v_err LIKE 'admission_ledger_immutable%'` - o texto da versao
-- antiga do gatilho. O gatilho vivo desde a `20260728211428_...:165` levanta
-- 'admission_ledger_windows e append-only (operacao: ...)', entao as duas linhas
-- saem `ok = false` mesmo com o UPDATE/DELETE realmente recusado. Medido em
-- 2026-12-08 em producao: 15 fronteiras, 2 falsos negativos.
-- `scripts/check-admission-ledger.ts:104` consulta `WHERE NOT ok`, logo o check
-- acusava falha inexistente.
--
-- Outro agente contornou isso com `public.admission_ledger_selftest_verified()`,
-- wrapper criado no painel que corrige o texto e nao tem nenhum consumidor no
-- repo. Aqui a assercao passa a exigir apenas a marca 'append-only', que vale
-- para as duas redacoes do gatilho; o wrapper fica sem uso (mantido no banco,
-- nao versionado).
--
-- ROLLBACK: `CREATE OR REPLACE` da definicao anterior em `20260728205845_...:175`.

BEGIN;

CREATE OR REPLACE FUNCTION public.admission_ledger_selftest()
 RETURNS TABLE(name text, ok boolean, detail text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := gen_random_uuid();
  v_ws timestamptz := timestamptz '2026-07-27 00:00:00+00';
  v_we timestamptz := timestamptz '2026-07-27 01:00:00+00';
  v_id uuid;
  v_err text;
BEGIN
  -- 1) linha válida entra
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted, first_at, last_at)
    VALUES (v_user, 'cam-1', v_ws, v_we,
            '{"admitted":2,"out_of_window":1}'::jsonb, 3, 2, v_ws, v_we)
    RETURNING id INTO v_id;
    RETURN QUERY SELECT 'linha válida aceita', true, ''::text;
  EXCEPTION WHEN OTHERS THEN
    RETURN QUERY SELECT 'linha válida aceita', false, SQLERRM;
  END;

  -- 2) contabilidade aberta é recusada (L1)
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted)
    VALUES (v_user, 'cam-2', v_ws, v_we, '{"admitted":2}'::jsonb, 3, 2);
    RETURN QUERY SELECT 'L1 soma dos baldes = total', false, 'aceitou livro aberto';
  EXCEPTION WHEN check_violation THEN
    RETURN QUERY SELECT 'L1 soma dos baldes = total', true, ''::text;
  END;

  -- 3) admitted precisa espelhar os dois baldes de admissão
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted)
    VALUES (v_user, 'cam-3', v_ws, v_we, '{"admitted":1,"no_scheme":1}'::jsonb, 2, 2);
    RETURN QUERY SELECT 'L2 admitted espelha os baldes', false, 'aceitou divergência';
  EXCEPTION WHEN check_violation THEN
    RETURN QUERY SELECT 'L2 admitted espelha os baldes', true, ''::text;
  END;

  -- 4) balde inventado é recusado
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted)
    VALUES (v_user, 'cam-4', v_ws, v_we, '{"inventado":1}'::jsonb, 1, 0);
    RETURN QUERY SELECT 'balde desconhecido recusado', false, 'aceitou balde inventado';
  EXCEPTION WHEN check_violation THEN
    RETURN QUERY SELECT 'balde desconhecido recusado', true, ''::text;
  END;

  -- 5) contagem negativa é recusada
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted)
    VALUES (v_user, 'cam-5', v_ws, v_we, '{"no_scheme":-1}'::jsonb, -1, 0);
    RETURN QUERY SELECT 'contagem negativa recusada', false, 'aceitou negativo';
  EXCEPTION WHEN check_violation THEN
    RETURN QUERY SELECT 'contagem negativa recusada', true, ''::text;
  END;

  -- 6) borda fora da janela é recusada (L3)
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted, first_at, last_at)
    VALUES (v_user, 'cam-6', v_ws, v_we, '{"admitted":1}'::jsonb, 1, 1,
            v_ws - interval '1 minute', v_we);
    RETURN QUERY SELECT 'L3 borda fora da janela recusada', false, 'aceitou borda fora';
  EXCEPTION WHEN check_violation THEN
    RETURN QUERY SELECT 'L3 borda fora da janela recusada', true, ''::text;
  END;

  -- 7) borda solitária é recusada (L4)
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted, first_at)
    VALUES (v_user, 'cam-7', v_ws, v_we, '{"indeterminate":1}'::jsonb, 1, 0, v_ws);
    RETURN QUERY SELECT 'L4 bordas emparelhadas', false, 'aceitou borda solitária';
  EXCEPTION WHEN check_violation THEN
    RETURN QUERY SELECT 'L4 bordas emparelhadas', true, ''::text;
  END;

  -- 8) janela invertida é recusada
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted)
    VALUES (v_user, 'cam-8', v_we, v_ws, '{}'::jsonb, 0, 0);
    RETURN QUERY SELECT 'janela invertida recusada', false, 'aceitou janela invertida';
  EXCEPTION WHEN check_violation THEN
    RETURN QUERY SELECT 'janela invertida recusada', true, ''::text;
  END;

  -- 9) origem em branco é recusada
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted)
    VALUES (v_user, '   ', v_ws, v_we, '{}'::jsonb, 0, 0);
    RETURN QUERY SELECT 'origem em branco recusada', false, 'aceitou origem vazia';
  EXCEPTION WHEN check_violation THEN
    RETURN QUERY SELECT 'origem em branco recusada', true, ''::text;
  END;

  -- 10) mesma janela duas vezes é recusada
  BEGIN
    INSERT INTO public.admission_ledger_windows
      (user_id, source_id, window_start, window_end, counts, total, admitted)
    VALUES (v_user, 'cam-1', v_ws, v_we, '{}'::jsonb, 0, 0);
    RETURN QUERY SELECT 'janela duplicada recusada', false, 'aceitou duplicata';
  EXCEPTION WHEN unique_violation THEN
    RETURN QUERY SELECT 'janela duplicada recusada', true, ''::text;
  END;

  -- 11) UPDATE é bloqueado
  BEGIN
    UPDATE public.admission_ledger_windows SET total = 99 WHERE id = v_id;
    RETURN QUERY SELECT 'append-only: UPDATE bloqueado', false, 'permitiu alteração';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    RETURN QUERY SELECT 'append-only: UPDATE bloqueado',
                        v_err LIKE '%append-only%', v_err;
  END;

  -- 12) DELETE é bloqueado
  BEGIN
    DELETE FROM public.admission_ledger_windows WHERE id = v_id;
    RETURN QUERY SELECT 'append-only: DELETE bloqueado', false, 'permitiu remoção';
  EXCEPTION WHEN OTHERS THEN
    GET STACKED DIAGNOSTICS v_err = MESSAGE_TEXT;
    RETURN QUERY SELECT 'append-only: DELETE bloqueado',
                        v_err LIKE '%append-only%', v_err;
  END;

  -- 13) cobertura: origem com admissão é 'covered'
  RETURN QUERY
  SELECT 'L6 covered', c.status = 'covered', c.status
  FROM public.admission_coverage(v_user, ARRAY['cam-1'], v_ws) c WHERE c.source_id = 'cam-1';

  -- 14) cobertura: origem esperada sem evento é 'no_data', nunca coberta
  RETURN QUERY
  SELECT 'L6 no_data nunca é coberta',
         c.status = 'no_data' AND c.dominant_reason IS NULL, c.status
  FROM public.admission_coverage(v_user, ARRAY['cam-fantasma'], v_ws) c
  WHERE c.source_id = 'cam-fantasma';

  -- 15) cobertura: eventos sem admissão viram lacuna com motivo dominante
  INSERT INTO public.admission_ledger_windows
    (user_id, source_id, window_start, window_end, counts, total, admitted)
  VALUES (v_user, 'cam-gap', v_ws, v_we, '{"no_scheme":3,"disabled":1}'::jsonb, 4, 0);

  RETURN QUERY
  SELECT 'L6 gap com motivo dominante',
         c.status = 'gap' AND c.dominant_reason = 'no_scheme',
         c.status || '/' || COALESCE(c.dominant_reason, 'null')
  FROM public.admission_coverage(v_user, ARRAY[]::text[], v_ws) c WHERE c.source_id = 'cam-gap';

  -- limpeza: o autoteste não deixa rastro (service_role ignora o gatilho? não —
  -- por isso removemos as linhas desabilitando o gatilho apenas nesta sessão).
  ALTER TABLE public.admission_ledger_windows DISABLE TRIGGER admission_ledger_immutable;
  DELETE FROM public.admission_ledger_windows WHERE user_id = v_user;
  ALTER TABLE public.admission_ledger_windows ENABLE TRIGGER admission_ledger_immutable;
END;
$function$;

REVOKE ALL ON FUNCTION public.admission_ledger_selftest() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admission_ledger_selftest() TO service_role;

COMMIT;
