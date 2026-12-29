# Aplicar uma migration em produção

Entrar na `main` não aplica nada no banco. A aplicação é manual, um arquivo por vez, pelo fluxo
**Migration em produção (manual)** (`.github/workflows/migrations-producao.yml`).

## Antes do primeiro uso (só o dono do repositório)

Em Settings, Environments, `production`:

1. **Required reviewers:** cadastre quem aprova. Sem aprovador, o fluxo para antes de conectar.
2. **Deployment branches:** deixe só a `main`.
3. **Secret do ambiente `SUPABASE_DB_URL`:** a conexão do projeto `pmzxbffnbenkmzpnbehb`. Guarde no
   ambiente, e não no repositório: assim só um job aprovado a recebe.

## Passo a passo

1. Pegue o sha do arquivo que está na `main`:
   `git show origin/main:supabase/migrations/<arquivo> | sha256sum`
2. Actions, **Migration em produção (manual)**, Run workflow, ramo `main`, modo **simular**. Roda tudo
   e desfaz: mostra se aplica sem erro.
3. Rode de novo com **aplicar**. A migration e o registro da versão entram na mesma transação, e o
   fluxo confere o registro no fim.
4. **conferir** compara, a qualquer hora, o registro com o arquivo da `main`, sem escrever.

O fluxo recusa: ramo diferente da `main`, sha diferente, versão já registrada e arquivo sem o par
`BEGIN;`/`COMMIT;`. Simular também segura as tabelas por alguns segundos; se uma trava passar de 5
segundos, ele desiste sem mudar nada.

A volta de cada migration está no cabeçalho do próprio arquivo. Vira outra migration, com PR.
