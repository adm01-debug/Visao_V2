-- Resgatado de volume Docker orfao (esquema 1b612807783c); NAO e migration.
-- Itens: FUNCTION:main_fn
-- Bancos de origem (exemplos): 0ea851f10208/postgres (+0)

CREATE FUNCTION public.main_fn() RETURNS TABLE(routine text, ran_at timestamp with time zone, severity text, reason text)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  stale_hours    constant int := 48;
  backlog_max    constant int := 10000;
  rec            record;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'acesso restrito a administradores';
  END IF;
  FOR rec IN
    SELECT 'partition_maintenance'::text AS r, x.ran_at, x.ok, false AS locked_out, 0::bigint AS backlog
    FROM (SELECT ran_at, ok FROM public.partition_maintenance_runs ORDER BY ran_at DESC LIMIT 1) x
    UNION ALL
    SELECT 'partition_drain', x.ran_at, x.ok, x.locked_out, COALESCE(x.quarantined,0)::bigint
    FROM (SELECT ran_at, ok, locked_out, quarantined FROM public.partition_drain_runs ORDER BY ran_at DESC LIMIT 1) x
    UNION ALL
    SELECT 'partition_quarantine', x.ran_at, x.ok, x.locked_out, COALESCE(x.total_quarantined,0)::bigint
    FROM (SELECT ran_at, ok, locked_out, total_quarantined FROM public.partition_quarantine_runs ORDER BY ran_at DESC LIMIT 1) x
  LOOP
    routine := rec.r;
    ran_at  := rec.ran_at;
    IF EXTRACT(EPOCH FROM (now() - rec.ran_at)) / 3600.0 > stale_hours THEN
      severity := 'critical'; reason := 'sem execução na janela de 48h';
    ELSIF NOT rec.ok THEN
      severity := 'critical'; reason := 'última execução falhou';
    ELSIF rec.backlog > backlog_max THEN
      severity := 'critical'; reason := 'backlog acima do limite';
    ELSIF rec.locked_out THEN
      severity := 'warning';  reason := 'execução adiada por trava concorrente';
    ELSIF rec.backlog > 0 THEN
      severity := 'warning';  reason := 'backlog residual sob controle';
    ELSE
      severity := 'none';     reason := 'saudável';
    END IF;
    RETURN NEXT;
  END LOOP;
END;
$$;
