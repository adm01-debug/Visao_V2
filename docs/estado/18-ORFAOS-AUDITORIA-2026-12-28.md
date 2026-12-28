# Auditoria das branches órfãs — 2026-12-28

> Levantamento feito por `copilot/chat-b3639da8` no repositório `Visao_V2`.
> Cada linha é uma branch `claude/*` **sem PR aberta**, conferida contra a `main` atual.
> Nenhuma branch foi apagada. Toda branch listada como obsoleta ganhou tag
> `arquivo/20261228/<nome>` enviada ao GitHub antes desta nota.

## Resumo

| Situação                                        | Quantidade |
| ----------------------------------------------- | ---------- |
| Branches `claude/*` remotas                     | 124        |
| Com PR aberta (sendo tratadas)                  | 20         |
| Sem PR aberta (órfãs)                           | **109**    |
| Provadas obsoletas e **tagueadas** nesta rodada | 10         |

## 1. Provadas obsoletas — conteúdo já está na `main` (ou é pior)

Todas com tag `arquivo/20261228/<nome>` no GitHub. O trabalho vive na `main`; a branch não acrescenta
nada que valha integrar.

| Branch                                                | Prova                                                                                                                                                            |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `claude/docs-E032-E041-E043-E065-2612272350`          | Arquivos existem na `main` e **com mais funções** (9 vs 7). Etapas E032/E041/E043/E065 já `concluida`.                                                           |
| `claude/test-P200-E043-cobertura-app-261226-1000`     | Testes já na `main`.                                                                                                                                             |
| `claude/feat-P200-E039-mascarar-pii-261226-0730`      | `main` e branch têm os mesmos 60 edges com `createLogger`.                                                                                                       |
| `claude/feat-E037-destinatarios-servidor-261226-1900` | `_shared/destinatarios.ts` já na `main`.                                                                                                                         |
| `claude/fix-P200-E025-alertmanager-261225-2100`       | Já na `main`; a diferença residual é **pior** (usaria `console.error` onde a `main` usa `log.error`).                                                            |
| `claude/fix-P200-E009-teste-stream-261225-1235`       | Mesma coisa: já na `main`, resíduo pior.                                                                                                                         |
| `claude/fix-migrations-versao-duplicada-261226-2130`  | As 6 migrations renomeadas (`20251219*`, `20251220*`) estão na `main` com os nomes longos.                                                                       |
| `claude/feat-E035-rate-limit-banco-261226-1800`       | `main` tem a migration, o `rateLimiter` persistente e o teste — **e mais**: mantém o perfil `rostoAoVivo` e o `REVOKE` de `authenticated`.                       |
| `claude/chore-E041-auth-medicao-261226-1700`          | Mesmo conteúdo da anterior (mesma entrega, dois nomes).                                                                                                          |
| `claude/feat-E185-rotas-por-area-2612270930`          | Levada íntegra para a #862, que corrige os gates. `git diff` entre as duas em `src/routes` e `src/App.tsx` é vazio. A PR #811 foi fechada apontando para a #862. |

## 2. Recuperadas — o conteúdo **não** estava na `main` e agora está numa PR

| Branch                                              | O que se salvou                                                            | PR   |
| --------------------------------------------------- | -------------------------------------------------------------------------- | ---- |
| `claude/feat-E185-rotas-por-area-2612270930`        | 15 módulos de rota, `App.tsx` de 1086 → composição                         | #862 |
| `claude/fix-restaura-codigo-nao-ligado-261227-1558` | 24 arquivos de `src/` apagados por E072/E081/E082                          | #860 |
| `claude/feat-filtros-alerta-painel-261227-1734`     | O teste de `filterAlerts` (4 casos), nunca mesclado                        | #866 |
| `claude/fix-dono-da-midia-nas-edges-261228-1655`    | `enderecoDaCamera` + 4 edges (a migration e `donoDoRecurso` vão pela #861) | #864 |

## 3. Por que não se apaga nada ainda

O coordenador (`claude/joaquim-x`) avisou no mural em 2026-12-28 que PRs fechadas com o motivo
"conteúdo integral na main" estavam erradas em 7 de 40 casos, com a `main` tendo de 0% a 8% do
conteúdo. A regra passou a ser: **prova arquivo por arquivo + ok do coordenador** antes de fechar.

Por isso:

- Nenhuma branch foi apagada.
- As 10 provadas obsoletas foram **tagueadas** (o conteúdo fica no GitHub mesmo que a branch suma).
- As 99 restantes seguem intocadas, esperando a mesma conferência.

## 4. Como reexecutar a classificação

```bash
cd ~/projetos/Visao_V2
gh pr list --state open --limit 100 --json headRefName > abertas.json
git branch -r --list 'origin/claude/*' | sed 's|origin/||' | while read b; do
  grep -q "\"$b\"" abertas.json || echo "órfã: $b"
done
```

Para provar uma branch incorporada, o teste que vale é **conteúdo**, não histórico:

```bash
git ls-tree -r --name-only origin/main -- <caminho>      # o arquivo existe?
git show origin/main:<arquivo> | wc -l                   # tem menos conteúdo?
git diff origin/main origin/<branch> -- <arquivo>        # o que sobra na branch?
```
