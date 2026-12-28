# Docker — guia rápido

O guia completo, com o que cada compose faz e as portas reais, é
**[DOCKER.md](DOCKER.md)**.

```bash
docker compose up -d                                    # stack completa
docker compose -f docker-compose.dev.yml up             # desenvolvimento
docker compose -f docker-compose.prod.yml up -d         # produção local
```

Copie `.env.example` para `.env` e preencha as variáveis `VITE_*`.
