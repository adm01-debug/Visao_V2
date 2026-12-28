# Mapa das migrations — repositório × produção (E094 / N-280)

> Gerado por `scripts/mapa-migrations.mjs` (somente leitura, `/database/query/read-only`).
> Projeto conferido: `pmzxbffnbenkmzpnbehb`.

## 1. Resumo

| Medida                          | Valor    |
| ------------------------------- | -------- |
| Arquivos no repositório         | **475**  |
| Versões registradas em produção | **59**   |
| Sem classificação (meta: 0)     | **0**    |
| Versões repetidas após esta PR  | **0**    |
| Arquivos só em produção         | **1**    |

| Situação    | Arquivos |
| ----------- | -------- |
| aplicado    | 29       |
| substituido | 269      |
| parcial     | 38       |
| ausente     | 21       |
| so-ddl      | 118      |

Leitura das categorias:

- **aplicado** — todos os objetos do arquivo existem e a versão está em `schema_migrations`.
- **substituido** — todos os objetos existem, mas a versão não está registrada: o schema entrou por outro caminho. Só falta `migration repair --status applied`.
- **parcial** — parte dos objetos existe. A migration rodou pela metade ou outra posterior alterou o objeto.
- **ausente** — nenhum objeto do arquivo existe no banco.
- **so-ddl** — o arquivo não cria tabela/função/policy/job (grants, comentários, dados). Não dá para decidir por objeto; vale o registro da versão.

## 2. Causa do erro `duplicate key (version)=(20251219)`

A `main` tinha **seis** arquivos com versão de 8 dígitos (`20251219_*`, `20251220_*`) — formato inválido para o Supabase, que exige 14 dígitos. Cinco deles compartilhavam exatamente a mesma versão `20251219`, o que viola a chave primária de `schema_migrations` e derrubava a Supabase Preview de **toda** PR do repositório.

Além disso, dois pares colidiam em `20261206000000` e `20261210160000`.

Esta PR renomeia os seis arquivos de versão curta para o timestamp longo real (ordem cronológica preservada) e desempata os dois pares com `...000001`. **Nenhum byte de SQL muda** — conferido por `git diff --stat` (`0 insertions, 0 deletions`) e sha256.

## 3. Objetos ausentes em produção

**38 arquivos parciais** e **21 ausentes**. Os que criam tabelas que hoje faltam no banco:

| Arquivo                                                   | Tabelas que faltam                                                    |
| --------------------------------------------------------- | --------------------------------------------------------------------- |
| `20251219013705_consolidated_all_gaps.sql`                | `continuous_analysis_configs`, `analysis_sessions`                    |
| `20251219013706_notification_config.sql`                  | `notification_history`, `notification_templates`                      |
| `20251219165757_streaming_support.sql`                    | `stream_stats`, `camera_snapshots`                                    |
| `20251219165811_continuous_analysis.sql`                  | `continuous_analysis_configs`, `analysis_sessions`, `rule_violations` |
| `20251219174956_clips.sql`                                | `recording_sessions`                                                  |
| `20251220120000_ppe_heatmap_tables.sql`                   | `heatmap_data`                                                        |
| `20260716181225_8dc3d9c1-b327-4eef-ba7d-811feaa5de85.sql` | ``                                                                    |
| `20260726155453_2303799f-6bd6-4f20-bb53-4fae1d384640.sql` | ``                                                                    |
| `20260726160312_a030319d-6cbf-4eda-8f72-534488c93caf.sql` | ``                                                                    |
| `20260726161031_f6cd3ef5-c6e9-449d-a26e-275592a89a9a.sql` | ``                                                                    |
| `20260726161239_27f9cf0b-0b1a-46ed-8088-d0f8f4989c8e.sql` | ``                                                                    |

As 7 tabelas ausentes (`analysis_sessions`, `camera_snapshots`, `continuous_analysis_configs`, `heatmap_data`, `recording_sessions`, `rule_violations`, `stream_stats`) pertencem aos módulos de streaming, análise contínua e EPI. **Não criar em produção sem autorização do dono** — é DDL (regra 8).

## 4. Repair proposto (não executado)

Para os **271 arquivos `substituido`**, os objetos já existem e só falta o registro da versão. O comando de repair exige autorização humana e não roda nesta etapa:

```bash
# somente após autorização; confere primeiro com --dry-run
supabase migration repair --status applied <versao> ...
```

## 5. Versões em produção sem arquivo no repositório

**Uma:** `20261227183000`. Criada direto no banco, fora do repositório — nenhum arquivo a
reproduz. Registrada aqui para que não se perca; quem for reconstruir a base do zero por migration
precisa extraí-la do histórico do banco antes.

## 6. Como reproduzir

```bash
export SUPABASE_ACCESS_TOKEN=...
node scripts/mapa-migrations.mjs          # resumo legível
node scripts/mapa-migrations.mjs --json   # mapa completo por arquivo
node scripts/mapa-migrations.mjs --entrada resposta.json   # offline
```

_Medido em 2026-12-28._
