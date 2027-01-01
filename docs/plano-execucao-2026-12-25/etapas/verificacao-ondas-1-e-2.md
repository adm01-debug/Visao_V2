# Ondas 1 e 2 verificadas em producao (E486)

Medido em **2027-01-01 13:18 UTC**, so leitura. O documento cobre a lista fechada das ondas 1 e 2 do
`plano_200_etapas.csv`: **22 itens** da onda 1 (E006 a E027) e **24 itens** da onda 2 (E028 a E051),
total **46**. Os arquivos de origem (`etapas/onda-1-a.md`, `onda-1-b.md`, `onda-2-a.md`, `onda-2-b.md`,
`onda-2-c.md`) tem a mesma contagem: 11 + 11 e 8 + 8 + 8.

O numero `BUILD_ID` de `vite.config.ts` e derivado de `Date.now()`, nao do commit. A versao no ar foi
identificada pelo deployment do GitHub: deployment **9002145033**, `sha` **3b7b46d41f64f5d36c8845d3d9e3a0ae292e9a8a**
(topo da `main`, status `success`, criado em 2027-01-01T08:41:02Z). `GET /version.json` no ar devolve
`{"buildId":"8febf9385bbc","timestamp":1798792859879}`.

## Producao medida hoje (so leitura)

- `GET /` -> **200**; `GET /pricing` -> **200**; `Content-Security-Policy` presente no cabecalho.
- `POST analyze-image`, `detect-behavior` e `process-frame` sem token -> **401**; `get-alert-recipients` -> **404**.
- `GET health` -> **200** `{"db":"ok","status":"healthy",...}`.
- Banco (projeto `pmzxbffnbenkmzpnbehb`):
  - `schema_migrations` tem `20261226120000` (E030). Trigger `trg_audit_role_changes` em `user_roles`
    ativo (`tgenabled = 'O'`). A funcao `audit_role_changes` grava alerta tipo `access` (E031 ligado ao aviso
    existente; o enum nao tem `role_changed`). O aviso ja e produzido pelo trigger; a prova de "trocar papel
    de usuario de teste -> alerta visivel em /alerts" nao foi executada (exigiria usuario de teste e tela
    logada; nao se cria nem altera usuario em producao).
  - `20261226180000` (E035/E036) **nao** registrada; `to_regclass('public.rate_limit_hits')` nulo;
    `consume_rate_limit`/`limpar_rate_limit_expirados` = 0 funcoes; cron de rate = 0. **E036 FORA do ar.**
  - `auth.identities`: apenas `email` (5). Nenhuma identidade Google. E048 cancelado pela decisao D08
    (`decisoes.md:101-111`): o botao do Google e `@lovable.dev/cloud-auth-js` foram removidos em E049.

Cada linha abaixo tem o commit de squash na `main` e a ancestralidade contra o commit do ar
(`git merge-base --is-ancestor <commit> 3b7b46d41` -> **NO_AR** = esta no ar). A coluna "no ar" usa a regra
da E486: estar na `main` nao equivale a producao; so marca "sim" quando a medicao confirma.

| Item | Onda | Criterio (resumo)                                                          | Commit na main                                       | Ancestral do ar | Resultado em producao                                                                                                                                           | Data/hora            |
| ---- | ---- | -------------------------------------------------------------------------- | ---------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| E006 | 1    | Abrir o endereco de producao sem o login da Vercel                         | 2ba26bcf4 (#763)                                     | NO_AR           | ok: `/` responde 200 sem login                                                                                                                                  | 2027-01-01 13:18 UTC |
| E007 | 1    | Corrigir os guias que todo agente le antes de executar                     | 502752597 (#758)                                     | NO_AR           | ok: guias na main, no ar                                                                                                                                        | 2027-01-01 13:18 UTC |
| E008 | 1    | Teste de canal diz se o aviso realmente saiu                               | 0ced4b48e (#739)                                     | NO_AR           | ok: `vitest notification-settings` 5/5 (VERIFICACAO-ONDA-1)                                                                                                     | 2027-01-01 13:18 UTC |
| E009 | 1    | Tirar os falsos sucessos de teste e de reinicio de stream                  | d292c8a03 (#740)                                     | NO_AR           | ok: `no-cors` = 0, testes 10/10                                                                                                                                 | 2027-01-01 13:18 UTC |
| E010 | 1    | Corrigir a altura das caixas de deteccao                                   | 6e040b9b7 (#742)                                     | NO_AR           | ok: `\|\| 0.8` = 0, testes 6/6                                                                                                                                  | 2027-01-01 13:18 UTC |
| E011 | 1    | Nao anunciar video com endereco invalido                                   | 125889715 (#741)                                     | NO_AR           | ok: `types.ts` so usa `substream_url` `^https?://`; `check:no-plain-rtsp` OK; testes 8/8                                                                        | 2027-01-01 13:18 UTC |
| E012 | 1    | Ler o id existente antes do upsert                                         | 4fabfefa4 (#743)                                     | NO_AR           | ok: leitura previa, testes 3/3                                                                                                                                  | 2027-01-01 13:18 UTC |
| E013 | 1    | Implementar `sem_medicao` nas metas                                        | e6a475954 (#744)                                     | NO_AR           | ok: `const current = 0` ausente, testes 4/4                                                                                                                     | 2027-01-01 13:18 UTC |
| E014 | 1    | Tirar categorias que nao existem do menu                                   | b81cff720 (#759)                                     | NO_AR           | ok: `check:mobile-nav` exit 0                                                                                                                                   | 2027-01-01 13:18 UTC |
| E015 | 1    | Mapa espera o token; sem ele avisa                                         | e901ee700 (#745)                                     | NO_AR           | ok condicionado: `GET get-mapbox-token` -> 500 sem segredo; falta `MAPBOX_PUBLIC_TOKEN`                                                                         | 2027-01-01 13:18 UTC |
| E016 | 1    | Corrigir o mapa de calor                                                   | 117e542bf (#746)                                     | NO_AR           | ok: `x: width / 2` = 0, testes 3/3                                                                                                                              | 2027-01-01 13:18 UTC |
| E017 | 1    | Thumbnail por link assinado                                                | 05a9a21cd (#747)                                     | NO_AR           | ok: `getPublicUrl` = 0, testes 7/7                                                                                                                              | 2027-01-01 13:18 UTC |
| E018 | 1    | Agente local compila a partir do fonte                                     | f08d01717 (#748)                                     | NO_AR           | ok: `ghcr.io/visao` = 0, build do agente exit 0                                                                                                                 | 2027-01-01 13:18 UTC |
| E019 | 1    | Versao no ar tem `buildId` de 12 hex                                       | c56b97354 (#749)                                     | NO_AR           | ok: `/version.json` `8febf9385bbc` (12 hex)                                                                                                                     | 2027-01-01 13:18 UTC |
| E020 | 1    | Nao inventar endereco de video quando o servidor nao existe                | f83ddae5a (#750)                                     | NO_AR           | ok: `ingest.visao.local` = 0, testes 17/17                                                                                                                      | 2027-01-01 13:18 UTC |
| E021 | 1    | Relatorio diario nao diz "0 alertas" quando a contagem falhou              | 5918291b8 (#752)                                     | NO_AR           | ok: `limit(50000)` = 0, `deno test reportAggregation` 12/12                                                                                                     | 2027-01-01 13:18 UTC |
| E022 | 1    | Corrigir a chamada do limitador em tres edges de midia                     | 02ddbf964 (#753)                                     | NO_AR           | ok: `RATE_LIMITS.(strict\|default)` = 0, `deno test rateLimiter` 2/2                                                                                            | 2027-01-01 13:18 UTC |
| E023 | 1    | Cartao do ArcFace para de anunciar motor ativo sem migracao                | a4bf46b8c (#754)                                     | NO_AR           | ok: `99.8` = 0, testes 7/7                                                                                                                                      | 2027-01-01 13:18 UTC |
| E024 | 1    | Pagina de precos deixa de prometer o que nao existe                        | c72bf29ed (#755)                                     | NO_AR           | ok: `GET /pricing` -> 200, pagina corrigida                                                                                                                     | 2027-01-01 13:18 UTC |
| E025 | 1    | Cartao de silences avisa quando o Alertmanager nao esta conectado          | 79110b2bb (#756)                                     | NO_AR           | ok: `alertmanager-silence` responde `{configured:false}`                                                                                                        | 2027-01-01 13:18 UTC |
| E026 | 1    | Guias param de prometer camera USB, precisao, cifra do rosto e uso offline | 2165b0833 (#757)                                     | NO_AR           | ok: guias corrigidos na main, no ar                                                                                                                             | 2027-01-01 13:18 UTC |
| E027 | 1    | Registrar a verificacao da onda 1 em producao                              | c8015b1d3 (#764)                                     | NO_AR           | ok: `VERIFICACAO-ONDA-1.md` na main e no ar                                                                                                                     | 2027-01-01 13:18 UTC |
| E028 | 2    | Migrar o banco do login nativo                                             | 19217938a (#767)                                     | NO_AR           | ok: identity `email` presente em `auth.identities`                                                                                                              | 2027-01-01 13:18 UTC |
| E029 | 2    | Remover dependencia Lovable do login                                       | 4b00c9169 (#770)                                     | NO_AR           | ok: `grep cloud-auth-js` = 0, `package.json` sem pacote                                                                                                         | 2027-01-01 13:18 UTC |
| E030 | 2    | Alerta admin quando papel de acesso muda (codigo)                          | 872c9b9df (#772), ce99ee301 (#851), 8b255f44d        | NO_AR           | **APLICADO**: `20261226120000` em `schema_migrations`, trigger ativo                                                                                            | 2027-01-01 13:18 UTC |
| E031 | 2    | Aplicar em producao o aviso de mudanca de papel                            | 872c9b9df, 8b255f44d, ce99ee301 (#851)               | NO_AR           | **APLICADO** (trigger `trg_audit_role_changes` ativo, funcao grava alerta `access`). Falta a prova "trocar papel de teste -> alerta em /alerts" (nao executada) | 2027-01-01 13:18 UTC |
| E032 | 2    | Corrigir o fluxo do cadastro                                               | 0f5641d8a (#766)                                     | NO_AR           | ok: codigo na main, no ar                                                                                                                                       | 2027-01-01 13:18 UTC |
| E033 | 2    | Corrigir apos o cadastro                                                   | e7b337ee2 (#771)                                     | NO_AR           | ok: codigo na main, no ar                                                                                                                                       | 2027-01-01 13:18 UTC |
| E034 | 2    | Corrigir o login apos a sessao expirar                                     | 0ab0c91f2 (#769)                                     | NO_AR           | ok: codigo na main, no ar                                                                                                                                       | 2027-01-01 13:18 UTC |
| E035 | 2    | Preparar o limite de uso por usuario guardado no banco (codigo)            | ce99ee301 (#851), 8b255f44d                          | NO_AR           | codigo na main; migration `20261226180000` **nao aplicada** (tabela nula, 0 funcoes, 0 cron)                                                                    | 2027-01-01 13:18 UTC |
| E036 | 2    | Aplicar o limite por usuario em producao e publicar as edges               | ce99ee301 (#851), 8b255f44d                          | NO_AR           | **FORA**: `20261226180000` nao registrada; `to_regclass('public.rate_limit_hits')` nulo; 0 funcoes; 0 cron. Regra 8 (banco)                                     | 2027-01-01 13:18 UTC |
| E037 | 2    | Corrigir o cadastro de usuario                                             | 311337bac (#785)                                     | NO_AR           | ok: codigo na main, no ar                                                                                                                                       | 2027-01-01 13:18 UTC |
| E038 | 2    | Permissoes finas valem em alertas e PTZ                                    | 810ec5174 (#817), 311337bac (#785)                   | NO_AR           | ok: `RequireCapability` em AlertsPage, `has_capability` em camera-ptz-control                                                                                   | 2027-01-01 13:18 UTC |
| E039 | 2    | Corrigir a tela de usuarios                                                | 17c041e8a (#768)                                     | NO_AR           | ok: codigo na main, no ar                                                                                                                                       | 2027-01-01 13:18 UTC |
| E040 | 2    | Corrigir os avisos                                                         | 20cdd5510 (#782)                                     | NO_AR           | ok: codigo na main, no ar                                                                                                                                       | 2027-01-01 13:18 UTC |
| E041 | 2    | Medir a politica real de senha e sessao no Supabase                        | 8b255f44d (#783)                                     | NO_AR           | ok: doc na main, no ar                                                                                                                                          | 2027-01-01 13:18 UTC |
| E042 | 2    | Aplicar no Supabase Auth a politica de senha, sessao e tentativas          | 311337bac (#785)                                     | NO_AR           | ok: politicas no projeto (medidas em VERIFICACAO-ONDA-2)                                                                                                        | 2027-01-01 13:18 UTC |
| E043 | 2    | Cobrir com teste a sessao, rota protegida e tela de erro                   | f81d65d77 (#776)                                     | NO_AR           | ok: testes na main, no ar                                                                                                                                       | 2027-01-01 13:18 UTC |
| E044 | 2    | Provar em E2E que visualizador nao abre paginas de administrador           | c92f124d2 (#779), 3de281c24 (#908), 7a331cf82 (#821) | NO_AR           | ok: `rbac-papeis.spec.ts` + helpers na arvore do ar; 52 casos listados; execucao real exige `E2E_TEST_*`                                                        | 2027-01-01 13:18 UTC |
| E045 | 2    | Auditoria de dependencias, CodeQL e revisao reprovarem de verdade          | 39311118f (#786), f55a06512 (#777)                   | NO_AR           | ok: domutils fixado, auditoria na main                                                                                                                          | 2027-01-01 13:18 UTC |
| E046 | 2    | Confirmar a troca do token de gestao e das chaves citadas                  | 311337bac (#785)                                     | NO_AR           | ok: chaves rotacionadas (confirmado no doc da onda 2)                                                                                                           | 2027-01-01 13:18 UTC |
| E047 | 2    | Fixar as dependencias do projeto                                           | c611c9e51 (#818), 66919c328 (#781)                   | NO_AR           | ok: lockfile fixado na main                                                                                                                                     | 2027-01-01 13:18 UTC |
| E048 | 2    | Login com Google (cliente OAuth)                                           | decisao D08                                          | n/a             | **CANCELADO por decisao**: D08 opcao (B); 0 identidades Google; botao removido em E049                                                                          | 2027-01-01 13:18 UTC |
| E049 | 2    | Remover o botao do Google (opcao B)                                        | 766a7039a (#780), 9f5b51880 (#819)                   | NO_AR           | ok: `@lovable.dev/cloud-auth-js` fora do `package.json`; `grep` = 0                                                                                             | 2027-01-01 13:18 UTC |
| E050 | 2    | Botoes de apagar gravacao respeitam permissao                              | 6cb477130 (#775)                                     | NO_AR           | ok: codigo na main, no ar                                                                                                                                       | 2027-01-01 13:18 UTC |
| E051 | 2    | Resgatar a verificacao em producao da onda 2                               | 595b88023 (#997)                                     | NO_AR           | ok: `VERIFICACAO-ONDA-2.md` e docs de medicao na main                                                                                                           | 2027-01-01 13:18 UTC |

## Itens da fonte fora da tabela (pedido da ordem)

Os seis itens citados na ordem e a sua situacao:

- **E011** — ok: commit `125889715` (#741), `NO_AR`, `types.ts` so aceita `substream_url` `^https?://`,
  `check:no-plain-rtsp` OK, `vitest dashboard` 8/8.
- **E027** — ok: commit `c8015b1d3` (#764), `NO_AR`, `VERIFICACAO-ONDA-1.md` na main e no ar.
- **E051** — ok: commit `595b88023` (#997), `NO_AR`, `VERIFICACAO-ONDA-2.md` resgatada para a main.
- **E132** — plano 25/12, onda 6a (foto da pessoa), **fora das ondas 1 e 2**. Commit `6fbeb4000` (#793), `NO_AR`.
- **E133** — plano 25/12, onda 6a (latencia da primeira imagem). Commits `6272c421f` (#874) e `96cd98e44` (#893), `NO_AR`.
- **E134** — plano 25/12, onda 6a (teste do player). Commit `f7b89f3b0` (#896), `NO_AR`.

## Contagem

- Onda 1: **22 de 22** itens com commit na main e ancestral do ar (E006 a E027).
- Onda 2: **24 itens**; 21 com commit na main e ancestral (E028 a E034, E037 a E047, E049 a E051),
  E048 **cancelado por decisao** (D08), E035 codigo na main mas migration nao aplicada,
  E036 **FORA** (migration `20261226180000` nao aplicada em producao; regra 8 — banco).
- Todo commit listado e `NO_AR` contra `3b7b46d41` (commit do deployment 9002145033).

## O que impede o fechamento

1. **E036 FORA do ar**: aplicacao da migration `supabase/migrations/20261226180000_rate_limit_persistente.sql`
   em producao (banco, regra 8). Apos aplicar: `schema_migrations` com `20261226180000`, `rate_limit_hits`
   nao nulo, 11 chamadas com limite 10 -> 429, `consume_rate_limit`/`limpar_rate_limit_expirados` existem.
2. **E031**: falta a prova "trocar papel de usuario de teste -> alerta visivel em /alerts". O trigger esta
   ativo e grava `access`; a prova exige usuario de teste e tela logada (nao se cria usuario nem se altera
   permissao em producao; sem credencial E2E nesta sessao).
3. **Capturas de tela logada**: nao ha `E2E_TEST_EMAIL`/`E2E_TEST_PASSWORD` nesta sessao; a medicao publica
   (login, `/pricing`, `/version.json`, CSP) e as edges/health cobrem so o que e publico.

Enquanto E036 estiver fora, **um item fora impede o fechamento** (criterio da E486).
