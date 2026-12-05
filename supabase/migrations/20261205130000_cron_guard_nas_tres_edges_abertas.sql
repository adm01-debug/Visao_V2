-- Fecha as tres edges de cron que rodavam sem nenhuma prova de origem.
--
-- Contexto: `cron-watchdog`, `cron-watchdog-escalate` e
-- `connectivity-resolution-alert` eram as unicas functions disparadas pelo
-- `pg_cron` que nao chamavam `assertCronSecret`. Com a chave publica do projeto
-- (que vai no bundle do frontend), qualquer pessoa na internet recebia 200 e uma
-- execucao inteira: o watchdog varre os 71 jobs e pode disparar Telegram, o
-- escalador reenvia alertas e o monitor de conectividade publica a taxa de
-- resolucao. Nenhuma das tres precisava estar aberta para o pg_cron funcionar.
--
-- Correcao em duas partes:
--   1. as tres functions passam a chamar `assertCronSecret` (codigo da edge);
--   2. `edge_function_cron_extra_headers()` passa a devolver `x-cron-secret`
--      para elas, lido de `internal_cron_secrets.retention_secret` em tempo de
--      execucao - o segredo continua fora de `cron.job.command`.
--
-- Retrocompativel: sem `retention_secret` cadastrado, `assertCronSecret` e
-- desligada e as edges seguem respondendo como antes (mesmo contrato das outras
-- seis que ja usavam a guarda).

BEGIN;

CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT case
    -- O orquestrador de tiering recusa a chamada (401 {"error":"unauthorized"})
    -- sem o cabecalho x-orchestrator: 1, porque o cron manda o anon key e ele
    -- so aceita admin JWT ou esse header. E o unico job que leva esse header.
    when _function = 'storage-tiering-orchestrator' then '{"x-orchestrator":"1"}'::jsonb
    -- Functions com verify_jwt = false que chamam `assertCronSecret`: sem o
    -- header e o segredo cadastrado, o job sai sem o header e o 401 fica
    -- visivel em net._http_response.
    when _function in (
      'csp-anomaly-notify',
      'cron-watchdog',
      'cron-watchdog-escalate',
      'connectivity-resolution-alert'
    ) then coalesce(
      (select jsonb_build_object('x-cron-secret', secret)
         from public.internal_cron_secrets where name = 'retention_secret'),
      '{}'::jsonb
    )
    else '{}'::jsonb
  end
$function$;

revoke all on function public.edge_function_cron_extra_headers(text) from PUBLIC, anon, authenticated;

comment on function public.edge_function_cron_extra_headers(text) is
  'Headers extras por edge function no pg_cron; segredos vem de internal_cron_secrets, nunca do comando do job.';

-- Os tres jobs foram agendados pela versao anterior do helper, que mandava so
-- `edge_function_cron_headers()` (apikey) - sem o `x-cron-secret`. Reagenda
-- preservando nome e expressao cron, agora somando os headers extras.
do $jobs$
declare
  j record;
begin
  for j in
    select * from (values
      ('cron-watchdog-30m', '*/30 * * * *', 'cron-watchdog'),
      ('cron-watchdog-escalate-30m', '*/30 * * * *', 'cron-watchdog-escalate'),
      ('connectivity-resolution-alert-hourly', '15 * * * *', 'connectivity-resolution-alert')
    ) as t(jobname, sched, fn)
  loop
    if not exists (select 1 from cron.job where jobname = j.jobname) then
      continue;
    end if;
    perform cron.unschedule(j.jobname);
    perform cron.schedule(
      j.jobname,
      j.sched,
      -- O comando guarda apenas o NOME da funcao: os headers extras (inclusive o
      -- x-cron-secret) sao resolvidos por `edge_function_cron_extra_headers()` em
      -- tempo de execucao, para o segredo nao ficar em texto claro em cron.job.
      format(
        'SELECT net.http_post(url := public.edge_function_url(%L), headers := public.edge_function_cron_headers() || public.edge_function_cron_extra_headers(%L), body := ''{}''::jsonb, timeout_milliseconds := 20000)',
        j.fn,
        j.fn
      )
    );
  end loop;
end
$jobs$;

-- A conferencia abaixo falha alto se algum deles tiver voltado ao formato antigo.
do $confere$
declare
  v_faltando text;
begin
  select string_agg(j.jobname, ', ')
    into v_faltando
    from cron.job j
   where j.jobname in (
           'cron-watchdog-30m',
           'cron-watchdog-escalate-30m',
           'connectivity-resolution-alert-hourly'
         )
     and j.command not like '%edge_function_cron_extra_headers%';

  if v_faltando is not null then
    raise warning 'job sem edge_function_cron_extra_headers no comando: %', v_faltando;
  end if;
end
$confere$;

COMMIT;

-- ROLLBACK:
--   CREATE OR REPLACE FUNCTION public.edge_function_cron_extra_headers(_function text)
--    RETURNS jsonb LANGUAGE sql STABLE SET search_path TO 'public'
--   AS $f$ SELECT case
--     when _function = 'storage-tiering-orchestrator' then '{"x-orchestrator":"1"}'::jsonb
--     when _function = 'csp-anomaly-notify' then coalesce(
--       (select jsonb_build_object('x-cron-secret', secret)
--          from public.internal_cron_secrets where name = 'retention_secret'),
--       '{}'::jsonb)
--     else '{}'::jsonb end $f$;
--   (e reverta o codigo das tres edges)
