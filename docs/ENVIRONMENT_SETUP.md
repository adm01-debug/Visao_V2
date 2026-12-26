# ⚙️ Configuração de Ambiente

## Variáveis de Ambiente

### Desenvolvimento (.env.development)

```env
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGc...
VITE_MEDIAMTX_HLS_URL=http://localhost:8888
```

### Produção (.env.production)

```env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGc...
VITE_MEDIAMTX_HLS_URL=https://mediamtx.exemplo.com
```

> O token do Mapbox **nao** entra no `.env` do front. Ele e segredo de servidor
> (`MAPBOX_PUBLIC_TOKEN`) e e servido pela edge `get-mapbox-token`; o cliente
> chama essa edge em `src/hooks/useMapboxToken.ts`.

## Supabase

### Iniciar Supabase Local

```bash
supabase start
```

### Variáveis Geradas

```
API URL: http://localhost:54321
GraphQL URL: http://localhost:54321/graphql/v1
DB URL: postgresql://postgres:postgres@localhost:54322/postgres
Studio: http://localhost:54323
Anon key: eyJhbGc...
Service role key: eyJhbGc...
```

## MediaMTX (Streaming)

### Docker Compose

```yaml
services:
  mediamtx:
    image: bluenviron/mediamtx:latest
    ports:
      - '8554:8554' # RTSP
      - '8888:8888' # HLS
    volumes:
      - ./mediamtx.yml:/mediamtx.yml
```

### mediamtx.yml

```yaml
paths:
  all:
    record: yes
    recordPath: ./recordings/%path/%Y-%m-%d_%H-%M-%S.mp4
```

## Secrets (GitHub Actions)

Os segredos dos workflows, pelo nome e pelo que cada um libera, estao
em `docs/CI-CD.md`. Valor nunca entra no repositorio.

A lista de secrets — nome por nome, com onde cada um é usado — está em
[`CI-CD.md`](CI-CD.md#secrets). Nenhum valor aparece em documentação.

## Verificar Configuração

```bash
# Verificar variáveis
npm run check:env-contract

# Testar conexão Supabase

# Contrato de variáveis de ambiente (o que o build exige x o que existe)
npm run check:env-contract
```
