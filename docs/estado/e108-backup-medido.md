# E108 — Backup do banco medido em produção (29/12/2026)

**Veredito:** existe backup automático, e ele **funciona**. O `BACKUP_RECOVERY.md` afirmava que "o plano Pro faz backup" sem nunca ter olhado; o `BACKUP.md` descrevia uma infraestrutura inteira que não existe. Os dois foram reescritos com o que foi medido.

## O que foi medido

### Backups

```bash
supabase backups list --project-ref pmzxbffnbenkmzpnbehb
```

| Região                    | Tipo     | Status    | Criado (UTC)        |
| ------------------------- | -------- | --------- | ------------------- |
| South America (São Paulo) | PHYSICAL | COMPLETED | 2026-12-28 09:47:15 |
| South America (São Paulo) | PHYSICAL | COMPLETED | 2026-12-27 09:47:19 |
| South America (São Paulo) | PHYSICAL | COMPLETED | 2026-12-26 09:47:26 |
| South America (São Paulo) | PHYSICAL | COMPLETED | 2026-12-25 09:47:24 |
| South America (São Paulo) | PHYSICAL | COMPLETED | 2026-12-24 09:52:43 |
| South America (São Paulo) | PHYSICAL | COMPLETED | 2026-12-23 09:47:29 |
| South America (São Paulo) | PHYSICAL | COMPLETED | 2026-12-22 09:47:27 |

- **Frequência:** diária, ~09:47 UTC (06:47 Brasília), automática.
- **Retenção observada:** 7 diários.
- **Tipo:** `PHYSICAL` (backup completo do cluster).
- **PITR:** não listado — só os diários.
- **RPO real: ~24 h.** O antigo documento prometia 1 h.

### Arquivos (Storage)

`GET /storage/v1/bucket` devolve **12 buckets**; a listagem de cada um devolveu **0 objetos**:

`person-photos`, `camera-thumbnails`, `heatmap-snapshots`, `recordings`, `avatars`, `camera-clips`, `camera-continuous`, `camera-snapshots`, `nvr-recordings`, `site-plans`, `clips`, `face-photos`, `snapshots`, `analysis-results`.

Como o backup do banco não inclui arquivos, hoje **não há nada a perder no Storage** — mas isso muda na primeira gravação real.

## O que estava documentado e não existe

Conferido contra o repositório e o projeto:

| Item do documento antigo                             | Situação                                                         |
| ---------------------------------------------------- | ---------------------------------------------------------------- |
| Scripts de backup                                    | nenhum no repositório (`ls scripts \| grep -i backup` → 0 antes) |
| Cron em `/opt/visao/scripts/`                        | máquina inexistente                                              |
| RPO < 1 h                                            | real é ~24 h                                                     |
| Cópia local com retenção de 30 dias                  | não existe                                                       |
| Exportação das codificações faciais                  | a tabela não existe no banco                                     |
| Alertas de "backup falhou / atrasado / espaço < 10%" | não implementados                                                |

## Consequência para a decisão do dono

Em uma falha hoje o pior caso é perder **um dia** de banco — que contém 2 câmeras e 38 alertas — e **ningum** arquivo. Risco baixo agora.

O risco cresce com o uso: quando houver gravação e faces reais, 24 h de perda passam a doer. Ligar **PITR** (decisão **D20**) reduz o RPO para minutos, com custo adicional do Supabase.

## Entregue nesta PR

- `docs/BACKUP.md` — reescrito do zero com números medidos, comando de conferência e procedimento real de restauração (painel do Supabase, não script).
- `docs/BACKUP_RECOVERY.md` — reduzido a um ponteiro para o `BACKUP.md`.

## Não verificado

- **Plano comercial** (Free/Pro) do projeto: a CLI não expõe o plano. O que se sabe é que há 7 backups físicos diários, o que indica plano pago.
- **RTO** (tempo de restauração): não exercitado. Um teste de restore real não foi feito — a ficha manda não gerar cópia do banco.
- A restauração pelo painel não foi executada.

## Rollback

`git revert` — só documentos, nenhuma configuração alterada.
