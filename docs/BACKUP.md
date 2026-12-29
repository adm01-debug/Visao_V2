# Backup e recuperação — o que existe de fato

**Medido em 29/12/2026** contra o projeto de produção `pmzxbffnbenkmzpnbehb` (região South America / São Paulo).
Este documento substitui a versão anterior, que descrevia scripts, cron e um RPO de 1 hora que **não existem**.

## Resumo para decidir

| Pergunta                                | Resposta medida                                              |
| --------------------------------------- | ------------------------------------------------------------ |
| Existe backup automático?               | **Sim** — backup físico diário gerenciado pelo Supabase      |
| Qual o último backup?                   | **28/12/2026 09:47 UTC** (concluído)                         |
| Quantos backups disponíveis?            | **7** — de 22/12 a 28/12/2026, um por dia, todos `COMPLETED` |
| Qual o RPO real?                        | **até ~24 h** (não 1 h)                                      |
| Há PITR (point-in-time recovery)?       | **Não configurado** — só os diários                          |
| Os arquivos (Storage) entram no backup? | **Não.** O backup cobre o banco, não os arquivos             |
| Há arquivo guardado hoje?               | **Não** — os 12 buckets estão com 0 objetos                  |

**Consequência em uma falha hoje:** perde-se no máximo um dia de dados do banco (que hoje são 2 câmeras e 38 alertas) e **nada** de arquivo, porque não há arquivo. É um risco baixo agora e cresce junto com o uso.

## Como conferir

```bash
supabase backups list --project-ref pmzxbffnbenkmzpnbehb
```

Saída em 29/12/2026:

```
REGION                    | BACKUP TYPE | STATUS    | CREATED AT (UTC)
South America (São Paulo) | PHYSICAL    | COMPLETED | 2026-12-28 09:47:15
South America (São Paulo) | PHYSICAL    | COMPLETED | 2026-12-27 09:47:19
South America (São Paulo) | PHYSICAL    | COMPLETED | 2026-12-26 09:47:26
South America (São Paulo) | PHYSICAL    | COMPLETED | 2026-12-25 09:47:24
South America (São Paulo) | PHYSICAL    | COMPLETED | 2026-12-24 09:52:43
South America (São Paulo) | PHYSICAL    | COMPLETED | 2026-12-23 09:47:29
South America (São Paulo) | PHYSICAL    | COMPLETED | 2026-12-22 09:47:27
```

Todos os dias às ~09:47 UTC (06:47 em Brasília), automático.

## Arquivos (Storage) — fora do backup

O backup do banco **não** inclui os arquivos do Storage. Buckets existentes, todos com **0 objetos** em 29/12/2026:

`person-photos`, `camera-thumbnails`, `heatmap-snapshots`, `recordings`, `avatars`, `camera-clips`, `camera-continuous`, `camera-snapshots`, `nvr-recordings`, `site-plans`, `clips`, `face-photos`, `snapshots`, `analysis-results`.

Conferir com:

```bash
curl -s -X POST "$SUPABASE_URL/storage/v1/object/list/<bucket>" \
  -H "apikey: $SUPABASE_SECRET_KEY" -H "Authorization: Bearer $SUPABASE_SECRET_KEY" \
  -H "Content-Type: application/json" -d '{"prefix":"","limit":1000}'
```

Quando houver gravação real, o Storage precisa de cópia própria — o backup diário não cobre.

## O que **não** existe

Estes itens estavam documentados na versão anterior deste arquivo e **não existem** (verificado):

- Scripts de backup no repositorio — nenhum existe.
- Cron em `/opt/visao/scripts/` — não há essa máquina.
- RPO de 1 hora — o real é ~24 h.
- Cópia local (`/var/visao/backups`) com retenção de 30 dias.
- Exportação das codificações faciais — **a tabela não existe** no banco.

## Procedimento de recuperação

Não existe botão "restaurar" via CLI. O caminho é o painel do Supabase (Database → Backups) ou o suporte do Supabase, escolhendo um dos 7 diários.

1. Abrir o painel do projeto `pmzxbffnbenkmzpnbehb` → Database → Backups.
2. Escolher o dia (até 7 dias atrás).
3. Restaurar para um projeto novo (recomendado) ou sobre o atual.
4. Reapontar `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e a `SUPABASE_SECRET_KEY` das edge functions.
5. Conferir: `cameras` = 2 e `alerts` > 0 (as contagens de referência em 29/12/2026).
6. Republicar as edge functions se estiver num projeto novo.

**RTO:** não medido. Depende do tempo de restauração do Supabase, que não foi exercitado.

## Decisões pendentes

- **D20** — ligar PITR (reduz o RPO de 24 h para minutos). Tem custo; decisão do dono.
- Cópia do Storage só passa a importar quando houver arquivo real.

## Registro

- Medição: 29/12/2026, `supabase backups list` + listagem dos buckets.
- Detalhe da auditoria: `docs/estado/e108-backup-medido.md`.
