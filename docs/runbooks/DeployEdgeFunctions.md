# Deploy das Edge Functions

O repositório **não tem workflow que publique edges**. Até 2026-12-05 nenhum
deploy de edge saía do CI (`grep "functions deploy" .github/workflows` → 0), e
isso já custou caro: migrations mergeadas na `main` ficavam **aplicadas no
código e não em produção**, e as edges correspondentes continuavam respondendo
com o código antigo (ver `docs/estado/10-PLANEJADO-VS-IMPLEMENTADO.md`, N-297 e
N-170).

## Descobrir o que está atrás antes de publicar (E098)

O `db:check:edge-deployed` responde só se a edge **existe**. Para saber se o que
está no ar é o que está na `main`:

```bash
export SUPABASE_ACCESS_TOKEN=...
npm run db:check:edge-version          # lista em horas de atraso
npm run db:check:edge-version -- --json
```

Exit `1` quando há edge publicada antes do último commit que tocou a pasta dela
ou um `_shared` que ela importa (ou `verify_jwt` diferente do `config.toml`);
exit `2` quando não dá para medir. Medido em 2026-12-29: **16 das 90 edges
atrasadas**, a pior com 597 h (`export-my-data`), ou seja, correções mescladas
que nunca chegaram ao ar.

## Ordem obrigatória

1. **Migration primeiro**, sempre. A edge nova chama RPCs que precisam existir.
2. **Deploy das edges** depois.
3. **Merge do PR** por último (o Vercel publica o front sozinho no merge).

Inverter 1 e 2 derruba a feature: a edge chama `store_ptz` num projeto cuja
função `set_ptz_password` ainda não existe.

## Comandos

```bash
export PATH="$HOME/.local/bin:$PATH"
export SUPABASE_ACCESS_TOKEN=$(grep -m1 -oiE "sbp_[a-z0-9]+" \
  "/home/joaquim_ataides/projetos/00 - Supabase - Credenciais/Visao_V2.txt")

# 1. migration (transacional, ON_ERROR_STOP)
PGPASSWORD="$(grep -m1 'Senha Postgree:' "/home/joaquim_ataides/projetos/00 - Supabase - Credenciais/Visao_V2.txt" | sed 's/^Senha Postgree: //' | tr -d '\r')" \
psql -h aws-0-sa-east-1.pooler.supabase.com -p 6543 \
  -U postgres.pmzxbffnbenkmzpnbehb -d postgres -v ON_ERROR_STOP=1 \
  -f supabase/migrations/<arquivo>.sql

# 2. edge
supabase functions deploy <nome> --project-ref pmzxbffnbenkmzpnbehb --use-api
```

Sem `SUPABASE_ACCESS_TOKEN` no ambiente, o CLI responde
`unexpected list functions status 403` — o token pessoal no `~/.supabase/access-token`
não tem permissão de plataforma.

## Conferir depois do deploy

```bash
# edge guardada por x-cron-secret deve responder 401 sem o header
curl -s -o /dev/null -w "%{http_code}\n" -X POST \
  "https://pmzxbffnbenkmzpnbehb.supabase.co/functions/v1/<nome>"

# o cron continua passando (o helper edge_function_cron_extra_headers injeta o header)
psql ... -c "select start_time, status, return_message
  from cron.job_run_details where jobid = <id> order by start_time desc limit 3;"
```

## Migrations órfãs

`supabase db push --dry-run` recusa o push quando o histórico remoto tem
versões sem arquivo local. Hoje são quatro:

```
20260731000000 20260731180000 20260731200000 20261202201000
```

Por isso a aplicação é feita com `psql -f <arquivo>`. Se um dia for reparar,
`supabase migration repair --status reverted <versão>` **não** desfaz o DDL —
só mexe no histórico.
