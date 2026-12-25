# Mapa do repo e comandos — VISÃO V2

Ler ao começar uma tarefa neste repo. Regras curtas em `AGENTS.md`
(seções **Stack e comandos** e **Grafo de código**).

## 1. Onde olhar primeiro (nesta ordem)

| Fonte                                                                  | Para que serve                                                                                              |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `docs/estado/01-FRONTEND.md` … `09-VALIDACAO.md` + `_FATOS_RUNTIME.md` | **Auditoria com evidência arquivo:linha.** É a verdade sobre o que funciona e o que só existe. Comece aqui. |
| `ESTADO_ATUAL.md`                                                      | Veredito em uma tela + contagem honesta por dimensão                                                        |
| `FUNCIONALIDADES_COMPLETAS.md`                                         | Inventário de funcionalidades                                                                               |
| `docs/runbooks/`                                                       | Runbook por alerta (SLO burn, probe, Glacier, deploy freeze, Alertmanager)                                  |
| `graphify-out/`                                                        | Grafo de código, quando existir (§5)                                                                        |
| `docs/agentes/`                                                        | Este conjunto: banco, github-ci, deploy-infra, mediamtx-streaming, regras-dominio                           |

⚠️ `README.md`, `ARCHITECTURE.md` e a maioria dos ~175 arquivos em `docs/` são **históricos e
otimistas** (badges de "269 tests passing", "coverage 85%", contagens de arquivo desatualizadas).
Servem de contexto, **não** de evidência. Divergiu da realidade → corrija no mesmo PR do fix.

## 2. Estrutura

```
src/              78 paginas (src/pages), 552 componentes, 176 hooks (.ts), 349 arquivos em lib/
                  + contexts, providers, stores, services, sdk, middleware, i18n, types
supabase/         functions/ (90 edges + _shared) ? migrations/ (471 .sql) ? seeds
scripts/          396 arquivos ? scripts/ci/ ? scripts/sql/
tests/            e2e/ (Playwright) ? load/ (k6) ? rls/
cypress/          suite legada de e2e
e2e via Playwright: playwright.config.ts ? unit: vitest.config.ts
docker/           stack do MediaMTX (ver mediamtx-streaming.md)
k8s/ observability/ agent/ workers/   (ver deploy-infra.md)
eslint-rules/     regras customizadas
reports/          saida de gates: bundle, deadcode, mobile-nav, qa-runs, quality-gates, simulations
```

Contagens medidas em 2026-12-25. Para refazer: `ls src/pages/*.tsx | wc -l`,
`find src/components -name "*.tsx" | wc -l`, `git ls-files "src/hooks/**" | grep -c "\.ts$"`,
`ls -d supabase/functions/*/ | grep -v _shared | wc -l`, `ls supabase/migrations/*.sql | wc -l`.

## 3. Comandos

Gerente de pacote: **npm** (`npm ci --ignore-scripts`). `package.json` e `bun.lock` estao **em paridade**
(medido em 2026-12-25: `node scripts/check-lockfile-parity.mjs` ? exit 0) ? ver `github-ci.md` ?3.

```sh
npm run type-check:strict          # gate do CI e dos hooks (tsconfig.strict.json)
npm run format:check               # Prettier — gate do CI
npx vitest run <caminho>           # só o que você tocou
npm run test -- --run              # suíte unitária inteira
npm run test:smoke                 # páginas principais (Playwright, chromium)
npm run check:migrations           # RLS + GRANT + search_path + BEGIN/COMMIT + ROLLBACK
npm run check:env-contract         # nomes de VITE_* que o código realmente lê
npm run check:csp                  # allowlist de CSP
npm run check:mobile-nav           # mb-mobile-nav só no MainLayout
npm run check:page-content         # <PageContent> como wrapper raiz
npm run validate:fortress-shinobi  # bateria de gates de segurança (rtsp, vault, env, mediamtx, migrations)
npm run qa:gates                   # quality gates por perfil
npm run audit:deadcode:check       # dead code com baseline
node scripts/ci/check-agents-md-integrity.mjs   # guard destas instruções
```


Node: **22** em todo lugar ? CI (`pr-test-suite.yml`), `.nvmrc` e `.node-version` (os tres medidos em
2026-12-25). `package.json` nao fixa `engines`; quem nao tiver Node 22 instalado troca com `nvm use`.
Para refazer a medicao: `cat .nvmrc .node-version` e `grep -rn "node-version" .github/workflows | head`.

## 4. Automação nova

Script novo vai em `scripts/` (ou `scripts/ci/` se for gate), com entrada no `scripts/README.md`.
Nunca em `src/` nem em `supabase/`. Antes de criar, procure: s?o 396 arquivos, 87 `db:check:*`, 98
`simulate:*` e 347 entradas em `package.json.scripts` ? a chance de j? existir equivalente ? alta:

```sh
node -e 'const s=require("./package.json").scripts;console.log(Object.keys(s).join("\n"))' | grep <tema>
```

## 5. Grafo de código (graphify)

O grafo vive em `graphify-out/`. Quando `graphify-out/graph.json` existir, use-o **antes** de grep:

```sh
graphify query "<pergunta>"        # subgrafo escopado — muito menor que GRAPH_REPORT.md
graphify path "<A>" "<B>"          # relação entre dois símbolos
graphify explain "<conceito>"      # conceito focado
```

`graphify-out/GRAPH_REPORT.md` só para revisão ampla de arquitetura.
`graphify-out/wiki/index.md`, se existir, serve de navegação em vez de ler fonte crua.

**Confira a frescura antes de confiar:**

```sh
git rev-parse --short HEAD
grep "Built from commit" graphify-out/GRAPH_REPORT.md
```

Divergiu → o auto-sync via N8N costuma corrigir em até 15 min; para forçar,
`graphify update . --force`. Depois de alterar código, `graphify update .` (só AST, sem custo de API).
Em sessão de nuvem o grafo pode não existir ou estar velho — siga sem ele, não invente conteúdo dele.
`GRAPH_REPORT.md` e `manifest.json` são versionados; `graph.json` não está versionado (regenere com `graphify update .`).

Hooks locais do Claude Code (`.claude/settings.json`) chamam `graphify hook-guard` antes de
`Bash|Grep|Read|Glob`; se o binário não existir no ambiente, o hook falha silenciosamente e você segue
com busca normal.

⚠️ O `graphify` sabe escrever uma seção `## graphify` no `CLAUDE.md` da raiz
(`.claude/skills/graphify/references/hooks.md:21-29`). Neste repo o `CLAUDE.md` é **só** `@AGENTS.md`:
se você vir conteúdo voltando pra lá, foi essa integração (ou o auto-sync via N8N) — mova para este
arquivo e deixe o `CLAUDE.md` com a linha única.

## 6. Convenções de código

Em `.claude/skills/visao-v2/SKILL.md` (espelhado em `.agents/skills/visao-v2/SKILL.md`): commits,
nomenclatura, onde ficam os testes. Regras de contribuição de issue/PR em `POSTING_RULES.md`.
