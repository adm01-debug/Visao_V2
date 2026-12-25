# Banco — VISÃO V2

Ler antes de qualquer SQL, migration, deploy de edge function ou diagnóstico de dados.
Regras curtas em `AGENTS.md` (seção **Banco**); aqui fica o detalhe.

## 1. Qual banco é o oficial

| Papel                                  | Project ref            | Observação                                                                                                                                                                                                                                                       |
| -------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Produção (oficial)**                 | `pmzxbffnbenkmzpnbehb` | Alvo único de DDL, seeds e deploy de edge functions. Migração concluída em 2026-07-31 (`docs/MIGRATION_PLAN.md:7`). Os seeds carregam o cabeçalho `-- Projeto: pmzxbffnbenkmzpnbehb` (`supabase/seed_gestao.sql:3`) e `scripts/seed-rules.mjs:6` aponta para lá. |
| **Lovable antigo — PROIBIDO escrever** | `fsisdfdwlbfeadwfqpir` | Projeto de origem. Continua citado em `docs/estado/*` (histórico). Todo tooling foi migrado para `pmzxbffnbenkmzpnbehb`.                                                                                                                                         |
| Externo, só leitura                    | `pgxfvjmuubtbowutlide` | CRM de outro produto (MCP `SUPABASE - GESTÃO DE CLIENTES`). Nunca alvo de DDL do VISÃO.                                                                                                                                                                          |
| Externo, só leitura                    | `doufsxqlfjyuvxuezpln` | Catálogo de outro produto (MCP `SUPABASE - GESTÃO DE PRODUTOS`). Nunca alvo de DDL do VISÃO.                                                                                                                                                                     |

`qnjozykmaeifjqpicaue` aparece só em fixture de teste de edge function
(`supabase/functions/health/index.test.ts`) — não é banco real, não use.

### O bug que isso causava (corrigido, medido em 2026-12-25)

o tooling de dev ja aponta para o projeto oficial (corrigido em 2026-11-22, PR #214).

Os 14 jobs de `pg_cron` que chamavam o host morto **foram corrigidos**: medido em 2026-12-25, os **70
jobs ativos** resolvem por `public.edge_function_url(...)` e executam com sucesso (`cron.job_run_details`
com `status=succeeded` em execucao seguida). A licao que fica: `net.http_post()` mede o **enfileiramento**,
nao a entrega -- sucesso no `pg_cron` nao prova que a edge respondeu. Para provar entrega, olhe
`net._http_response` e o `status_code` de cada resposta.

**Seguranca dos crons:** das 70 edges de cron, **68** recebem o segredo por
`public.edge_function_cron_extra_headers(nome)` e **2** por `public.cron_internal_secret()`. Teste anonimo
com a chave publica devolve **401** em `cron-watchdog`, `monitoring-center-dispatch`,
`maintenance-alerts-dispatch`, `vault-coverage-watchdog`, `stream-health-probe` e `webhook-retry`. A regra
que sustenta isso e a migration `20261211120000_crons_entregam_segredo_a_todas_as_edges.sql`, que tem um
bloco `DO $prova$` que aborta se alguma edge de cron ficar sem segredo. Cron novo **sem** segredo quebra esse
contrato -- a edge passa a ser acionavel por qualquer um na internet.

## 2. Acesso ao banco nesta sessao

Existe o conector **`SUPABASE_VISAO_V2_MCP`**, apontado para `pmzxbffnbenkmzpnbehb`, com
`supabase_db_query` (SQL), `supabase_functions_invoke`/`ping` e inspecao de schemas. Ele expoe **90
ferramentas**, incluindo escrita -- use com o cuidado do `AGENTS.md`.

Se ele nao estiver carregado na sessao, o mesmo conector responde por HTTP em JSON-RPC: o endereco esta em
`mcp-config.json` na entrada `SUPABASE_VISAO_V2_MCP`. Duas armadilhas medidas em 2026-12-25:

- o servidor devolve **403** para `User-Agent` padrao de script (Python `urllib`, `curl`) -- mande um
  `User-Agent` proprio;
- `supabase_db_query` executa **um** statement por chamada; um `select` com varias colunas agrupadas numa
  linha so funciona, mas varios `select` separados por `;` devolvem `statements: 0`.

Os MCPs de **outros produtos** (CRM, Catalogo) continuam carregados na mesma sessao -- confira o projeto
antes de usar qualquer um, porque os nomes sao parecidos e um `execute_sql` no MCP errado escreve no banco
de outro produto.

Leitura sem MCP: Supabase CLI com `--project-ref pmzxbffnbenkmzpnbehb` (token do dono) ou o painel.
**Nunca** declare SQL "aplicado" sem saida de comando. Sem acesso e reporte e pare (`AGENTS.md` -- Postura).

## 3. Fluxo de DDL (obrigatório)

1. Arquivo novo em `supabase/migrations/<AAAAMMDDHHMMSS>_<slug>.sql` — nunca editar migration já aplicada.
2. `npm run check:migrations` (`scripts/lint-migrations.mjs`) verde.
3. PR → merge em `main` → só então aplicar no projeto oficial. **Nunca aplicar de branch aberta**: o banco
   passaria a ter schema que a `main` não tem.
4. Depois de aplicar: confirmar com query real (contagem, `\d` da tabela, policy listada) e anexar na PR.
5. Destrutivo (`DROP`, `TRUNCATE`, `DELETE` sem filtro, remoção de coluna com dado) → **só com o dono**.

### Regras que o lint cobra (`scripts/lint-migrations.mjs:5-17`)

| Regra | O que exige                                                         |
| ----- | ------------------------------------------------------------------- |
| R1    | Tabela `public.X` com RLS habilitado em algum ponto da história     |
| R2    | `GRANT` para `authenticated` ou `service_role`                      |
| R3    | Função `SECURITY DEFINER` com `SET search_path` no bloco de criação |
| R5    | `GRANT ... TO PUBLIC` pede justificativa                            |
| R6    | Migration dentro de `BEGIN;`/`COMMIT;`                              |
| R7    | Bloco `-- ROLLBACK:` documentando como reverter                     |

Baselines: R1-R5 valem para arquivos `>= 20260716`; R6/R7 para `>= 20260905` — migration antiga não é
reescrita (`scripts/lint-migrations.mjs:26,37`). Supressão pontual: `-- lint-ignore: R<n> motivo`.

## 4. Checagens de banco já prontas

`package.json` tem **74 scripts `db:check:*`** e **101 `simulate:*`/`sim:*`**. Antes de escrever
verificação nova, procure a que já existe:

```sh
node -e 'const s=require("./package.json").scripts;console.log(Object.keys(s).filter(k=>k.startsWith("db:check")).join("\n"))'
npm run db:check:all        # roda a bateria (definer, rls, dba, partitions, drain, quarantine, ...)
                            # no modo do CI: os guardrails marcados ':ci' avisam em vez de
                            # reprovar quando falta a migration (banco atrasado). Para diagnóstico
                            # estrito use os comandos dedicados, ex.: `npm run db:check:cron-jobs`.
npm run db:check:rls        # scripts/check-rls-exposure.mjs
npm run db:check:definer    # SECURITY DEFINER sem search_path
```

Eles falam com banco real: exigem credencial no ambiente e contam como leitura de produção.

## 5. Ambientes

- **Produção**: só leitura para diagnóstico. DDL apenas pelo fluxo acima.
- **Teste**: Postgres descartável (container). Nunca "testar" direto em produção.
- **Dev local**: `.env.local`/`.env.development`; sem as variáveis locais o front aponta para o Supabase
  de produção — assuma produção até provar o contrário (`.env.example`, `.env.local.example`).
- **Edge functions**: 74 em `supabase/functions/` + `_shared`. 9 delas retornam 500 em runtime enquanto os
  19 secrets não forem setados (`docs/MIGRATION_PLAN.md:18`). Secret só via `supabase secrets set` ou painel,
  nunca em código.
- Tabelas: 169 com RLS em 100% delas na medição de 2026-08-16 (`ESTADO_ATUAL.md:10`). Toda tabela nova
  nasce com RLS e policy por tenant — ver `regras-dominio.md`.
