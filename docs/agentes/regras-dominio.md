# Regras de domínio — VISÃO V2

Ler ao mexer em câmeras, evidências, zonas, alarmes, colaboração, retenção ou qualquer tela nova.
Regras curtas em `AGENTS.md`.

## 1. Dono do dado: toda tabela nova nasce com dono e com policy que o respeita

O isolamento do produto e por dono do dado. Cada tabela nova em `public` declara
**uma** coluna de dono e uma policy que a usa como condicao de acesso:

| Caso                    | Coluna de dono          | Policy de referencia                                              |
| ----------------------- | ----------------------- | ----------------------------------------------------------------- |
| Dado de uma organizacao | `organization_id`       | `organization_id IN (SELECT public.collab_user_orgs(auth.uid()))` |
| Dado de uma pessoa      | `user_id`               | `user_id = auth.uid()`                                            |
| Registro de quem agiu   | `user_id` ou `owner_id` | leitura pelo proprio autor, escrita so por `service_role`         |

Toda tabela nova tambem:

1. nasce com RLS habilitado;
2. nasce com `GRANT` explicito para `authenticated`/`service_role`;
3. nasce com `created_at`/`updated_at` quando o dado muda.

Os itens sao cobrados por `npm run check:migrations`:

- **R1** — tabela sem RLS;
- **R2** — tabela sem GRANT;
- **R9** — tabela sem coluna de dono (`user_id`, `owner_id`, `organization_id`,
  `owner_org_id`, `org_id`) **ou** com a coluna mas sem nenhuma policy cujo
  `USING`/`WITH CHECK` cite a coluna (policy que so checa papel nao separa dado
  de ninguem e nao conta).

Tabela interna — catalogo, fila de sistema, log de infraestrutura que nao tem
dono por natureza — se justifica na propria linha, com motivo escrito:

```sql
-- lint-ignore: R9 fila de sistema: so service_role escreve e le, nao ha dono
```

Policy irrestrita, policy ligada a `PUBLIC` e funcao `SECURITY DEFINER` exposta
a `anon` **falham o merge** — nao tente contornar com `lint-ignore`.

As tabelas anteriores a esta regra que ainda nao declaram dono estao listadas em
[separacao-de-dados-e122.md](../estado/separacao-de-dados-e122.md), com o motivo
de cada uma e a ordem de migracao. Migrar dado existente e etapa propria, com
aprovacao — a R9 nao retroage e nao muda policy nem coluna do que ja esta no ar.

## 2. Credencial de câmera: só pela vault

`cameras.stream_url` carrega usuário e senha do equipamento. Só duas edges podem ler a coluna:
`camera-credentials-vault` e `resolve-camera-url` (gate `check:no-plain-rtsp`). Qualquer outro worker que
precise de stream pede à vault.

Toda `action` da vault precisa de `logVaultAudit(...)` **no mesmo case block** — cobrado por
`npm run check:vault-audit-coverage` (`scripts/check-vault-audit-coverage.mjs`). Acesso a credencial sem
trilha de auditoria é falha de compliance, não detalhe.

## 3. Evid?ncia e cadeia de cust?dia

Fluxo j? implementado, com edges pr?prias ? n?o reimplemente, estenda:
`evidence-seal` -> `evidence-share`, com `timeline-attest` e a tela `AttestationConferencePage`.
S?o **tr?s** edges reais (`supabase/functions/evidence-seal`, `evidence-share`, `timeline-attest`);
Nao procure uma edge com o nome das categorias de menu acima (ex.: a categoria que agrupa os selos em
lote): ela e **tela**, e o dado vem das tr?s edges listadas. Fonte: `ls -d supabase/functions/evidence-*`
e `supabase/functions/timeline-attest`.

Reten??o: a passagem de quente para frio ? feita por `archive-warm-to-cold`; reten??o tem registro pr?prio
(`db:check:retention-registry`, `db:check:retention-alerts`).

M?tricas do centro de monitoramento ficam em `monitoring_center_accounts`, lida pelas edges
`monitoring-center-dispatch` e `monitoring-center-*`; n?o crie tabela paralela para o mesmo dado.

## 4. Biometria e dados sensíveis (LGPD)

Reconhecimento facial, placas e comportamento produzem dado pessoal sensível:
`recognition_logs`, `plate_detections`, pessoas/blacklist/VIP, `detect-faces`, `compare-faces`,
`analyze-license-plate`, `detect-behavior`.

- Nunca envie imagem, embedding facial ou placa para serviço externo que não esteja já no
  `.env.example`/CSP.
- Nunca relaxe RLS dessas tabelas "para debugar" — use `service_role` em query de diagnóstico, só leitura.
- `delete-my-account` bloqueia o acesso e não apaga nada; quem reativa é o administrador (`admin-users`, `unblock`). Não faça `DELETE` manual.
- CSP tem allowlist cobrada por `npm run check:csp`; host novo exige entrada lá e justificativa na PR.

## 5. Alarmes, zonas e admissão de evento

Conceitos com tabelas, gates e simulações próprios — procure antes de criar:
esquemas de alarme (`db:check:alarm-schemes`, `db:check:alarm-recurrence`, `AlarmSchemesPage`),
armado agora (`db:check:armed-now`), admissão de evento e seu ledger
(`db:check:event-admission`, `db:check:admission-ledger`, `admission-backlog`, `admission-reconcile`,
`admission-trend-alert`, `admission-orphan`, `admission-retention`), escalonamento
(`db:check:escalation`, `escalation-profiles`, `escalation-decay`), silêncio de dispositivo
(`db:check:device-silence`), supressão e quarentena (`db:check:quarantine`, `suppression-retention`).

Regra: antes de escrever verificação nova de domínio, liste os `db:check:*` e `simulate:*`
(74 + 101 scripts) — a chance de já existir é alta.

## 6. Padrão de tela (cobrado por gate)

- Página nova em `src/pages/*.tsx` usa `<PageContent>` como wrapper raiz
  (`npm run check:page-content`; hoje em modo warn, com lista `PENDING_MIGRATION`).
- A classe `mb-mobile-nav` é aplicada **uma única vez** em
  `src/components/layout/MainLayout.tsx` — página nenhuma redeclara
  (`npm run check:mobile-nav`, falha o CI).
- Rota nova = `lazy()` em `src/App.tsx` + entrada na navegação. Sem entrada na UI não é entregue.
- Estados de erro, loading e vazio são obrigatórios; skeleton tem gate anti-CLS
  (`npm run check:skeletons`).
  São 76 rotas registradas em `src/App.tsx` (`lazy(`) e 549 componentes em `src/components`. Procure o equivalente antes de criar outro.

## 7. Centrais de monitoramento e colaboração

`monitoring_centers` e a malha de colaboração têm governança, notificações, silêncio, retenção e badge de
navegação próprios (`db:check:monitoring-centers`, `collab-network`, `collab-governance`,
`collab-notifications`, `collab-silence`, `collab-retention`, `collab-nav-badge`,
`collab-entry-lifecycle`). Mudança aí afeta quem recebe alarme de quem — trate como mudança de
arquitetura: chame o dono.
