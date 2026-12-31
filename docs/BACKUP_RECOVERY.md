# Recuperação após desastre

Este guia agora tem fonte única: **[BACKUP.md](./BACKUP.md)**.

Resumo do que está medido (29/12/2026):

- Backup **físico diário**, automático, do Supabase — 7 dias disponíveis, último em 28/12/2026 09:47 UTC.
- **RPO real ~24 h.** Não há PITR configurado (decisão D20).
- O backup **não** inclui arquivos do Storage. Hoje os 12 buckets estão vazios.
- A restauração é feita pelo painel do Supabase (Database → Backups) — não há comando no repositório.

A versão anterior deste documento citava `backup-db.sh`, cron local e exportação de `face_encodings`; nada disso existe.
