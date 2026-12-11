-- Guardrail dos privilegios de tabela que a RLS nao cobre.
--
-- TRUNCATE, TRIGGER, REFERENCES e MAINTAIN nao passam por policy de linha: quem
-- tem o privilegio derruba/reescreve a tabela inteira sem ser barrado pela RLS.
-- Nenhuma tela da Data API usa esses privilegios, entao `anon` e `authenticated`
-- nunca deveriam ter.
--
-- Suite report-only: roda dentro de BEGIN ... ROLLBACK.
\set ON_ERROR_STOP on

begin;

do $guardrail$
declare
  v_tabelas text[];
  v_defaults text[];
  v_qtd int;
begin
  select array_agg(format('%s (%s)', c.oid::regclass, p.priv) order by c.oid::regclass::text, p.priv)
    into v_tabelas
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    cross join (values ('TRUNCATE'), ('TRIGGER'), ('REFERENCES')) as p(priv)
   where n.nspname = 'public'
     and c.relkind in ('r', 'p')
     and (has_table_privilege('anon', c.oid, p.priv)
       or has_table_privilege('authenticated', c.oid, p.priv));

  if current_setting('server_version_num')::int >= 170000 then
    select coalesce(v_tabelas, '{}') || coalesce(array_agg(format('%s (%s)', c.oid::regclass, 'MAINTAIN') order by c.oid::regclass::text), '{}')
      into v_tabelas
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind in ('r', 'p')
       and (has_table_privilege('anon', c.oid, 'MAINTAIN')
         or has_table_privilege('authenticated', c.oid, 'MAINTAIN'));
  end if;

  v_qtd := coalesce(array_length(v_tabelas, 1), 0);

  if v_qtd > 0 then
    raise exception '1) % tabela(s) de public concedem TRUNCATE/TRIGGER/REFERENCES/MAINTAIN a anon ou authenticated; primeiras 10: %',
      v_qtd, array_to_string(v_tabelas[1:10], ', ');
  end if;

  select array_agg(format('%s recebe %s por DEFAULT PRIVILEGES do dono %s', papel, a.privilege_type, dono))
    into v_defaults
    from (
      select pg_get_userbyid(d.defaclrole) as dono,
             pg_get_userbyid(a.grantee) as papel,
             a.privilege_type
        from pg_default_acl d
        join pg_namespace n on n.oid = d.defaclnamespace
        cross join lateral aclexplode(d.defaclacl) as a
       where n.nspname = 'public'
         and d.defaclobjtype = 'r'
         and pg_get_userbyid(d.defaclrole) = 'postgres'
         and pg_get_userbyid(a.grantee) in ('anon', 'authenticated')
    ) a
   where a.privilege_type in ('TRUNCATE', 'TRIGGER', 'REFERENCES', 'MAINTAIN');

  if coalesce(array_length(v_defaults, 1), 0) > 0 then
    raise exception '2) DEFAULT PRIVILEGES do dono postgres em public volta a conceder privilegio perigoso a role da API (toda tabela nova nasce furada): %',
      array_to_string(v_defaults, '; ');
  end if;

  raise notice 'OK: nenhuma tabela de public expoe TRUNCATE/TRIGGER/REFERENCES/MAINTAIN para anon ou authenticated.';
end;
$guardrail$;

rollback;
