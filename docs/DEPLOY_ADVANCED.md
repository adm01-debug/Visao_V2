# Deploy avançado

O guia é único: **[DEPLOYMENT.md](DEPLOYMENT.md)**.

O que antes ficava aqui e continua valendo:

- **Rollback:** painel da Vercel → _Deployments_ → `⋯` → _Rollback_; ou
  `vercel rollback`.
- **Docker / on-premise:** `docs/DOCKER.md`.
- **Migrations e edge functions:** `docs/DATABASE.md`.
- **Checks e segredos do CI:** `docs/CI-CD.md`.

Ambientes: produção é o deploy de `main` na Vercel; PRs geram preview, que não é
homologação.
