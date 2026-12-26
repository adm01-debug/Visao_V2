# 🐳 Docker — o que os compose deste repositório fazem

O deploy oficial é a Vercel (`docs/DEPLOYMENT.md`). Docker aqui serve para rodar a
stack completa em máquina própria. Este documento descreve **só** o que existe no
repositório — os arquivos `Dockerfile`, `docker-compose.yml`,
`docker-compose.dev.yml` e `docker-compose.prod.yml` são a fonte da verdade.

## Dockerfile

Multi-stage (`Dockerfile`):

1. `node:22-alpine` — `npm ci --ignore-scripts --legacy-peer-deps` e `npm run build`.
   As variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` e
   `VITE_MEDIAMTX_URL` entram como `--build-arg`.
2. `nginxinc/nginx-unprivileged:alpine` — copia `docker/nginx.conf` e `dist/`.
   Escuta na **8080**, roda como usuário `nginx` (sem root), com `HEALTHCHECK`
   em `http://127.0.0.1:8080/`.

## docker-compose.yml — stack completa

| Serviço    | Imagem / build               | Portas publicadas                                                           | Volumes                                             |
| ---------- | ---------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------- |
| `app`      | build do `Dockerfile`        | `3000:8080`                                                                 | —                                                   |
| `mediamtx` | `bluenviron/mediamtx:latest` | 8554 (RTSP), 1935 (RTMP), 8888 (HLS), 8889 (WebRTC), `127.0.0.1:9997` (API) | `./docker/mediamtx.yml` (ro), `mediamtx-recordings` |
| `redis`    | `redis:7-alpine`             | 6379                                                                        | `redis-data`                                        |

Rede própria `visao-network`. O healthcheck do `app` aponta para
`http://localhost/health`, que é a porta **80** — o container escuta **8080**.

## docker-compose.dev.yml — desenvolvimento

`app` (comando `npm run dev -- --host`, porta 5173, código montado no container),
`storybook` (6006) e `test` (`npm run test:coverage`). Os três usam
`target: development`, estágio que **não existe** no `Dockerfile` atual — o compose
de desenvolvimento precisa ser ajustado antes de voltar a ser usado.

## docker-compose.prod.yml — produção local

Só o serviço `app`, publicado em `80:80`. O container escuta **8080**, então a
porta precisa ser `80:8080` para funcionar.

## Comandos

```bash
# stack completa
docker compose up -d

# build da imagem
docker build -t visao:latest \
  --build-arg VITE_SUPABASE_URL=$VITE_SUPABASE_URL \
  --build-arg VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY \
  --build-arg VITE_MEDIAMTX_URL=http://mediamtx:8888 .

# logs
docker compose logs -f app

# shell no container
docker compose exec app sh
```

## Variáveis de ambiente

```env
VITE_SUPABASE_URL=https://<projeto>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<chave publishable>
VITE_MEDIAMTX_URL=http://mediamtx:8888
```

`VITE_*` é público por definição (vai no bundle).

---

_Última atualização: dezembro de 2026 (etapa E180 do plano de 200 etapas)._
