# Credenciais de CI que este repositorio usa

Nenhum valor fica escrito aqui. O que existe, para que serve e onde mora.

| Nome                                                 | Onde fica                                                        | Para que serve                                                                                                                                                                                                        | Gravada por                                                                                     |
| ---------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `SUPABASE_ACCESS_TOKEN`                              | secret do repositorio (Settings, Secrets and variables, Actions) | Management API: publicar edge functions (`deploy-edges.yml`) e aplicar migration em producao (`aplicar-migration-prod.yml`). E um token pessoal do Supabase (`sbp_`) da conta dona do projeto `pmzxbffnbenkmzpnbehb`. | Copilot, 29/12, a pedido do coordenador. Sem ele o `deploy-edges` nao publica (warning e pula). |
| `VITE_SUPABASE_PROJECT_ID`                           | secret do repositorio                                            | Diz qual projeto e o de producao.                                                                                                                                                                                     | anterior                                                                                        |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | secret do repositorio                                            | Build do app (chave publica, vai no bundle).                                                                                                                                                                          | anterior                                                                                        |

## O que NAO existe aqui

- `SUPABASE_DB_URL` (conexao direta Postgres) nao existe neste repositorio. Por isso a aplicacao de migration
  usa a Management API, e nao `psql`.

## Regras

- Ambiente, revisor e segredo de repositorio nao se mexe sem avisar antes no mural.
- Aprovar ambiente de producao (quando o GitHub pede revisor) e ato do dono, em pessoa. Chat nenhum aprova.
- Token vazado em conversa, log ou commit se rotaciona.
