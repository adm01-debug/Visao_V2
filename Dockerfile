# ============================================
# VISÃO - Sistema de Vigilância Inteligente
# Dockerfile para Produção
# ============================================

# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Copiar arquivos de dependências
COPY package*.json package-lock.json ./

# Instalar dependências (inclui devDependencies: o build roda tsc + vite)
# --legacy-peer-deps: mesma politica do .npmrc do projeto (legacy-peer-deps=true),
# que nao e copiado para a imagem (so package*.json/package-lock.json acima).
RUN npm ci --ignore-scripts --legacy-peer-deps

# Copiar código fonte
COPY . .

# Build arguments para variáveis de ambiente
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_MEDIAMTX_URL

# Setar variáveis de ambiente para build
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_PUBLISHABLE_KEY=$VITE_SUPABASE_PUBLISHABLE_KEY
ENV VITE_MEDIAMTX_URL=$VITE_MEDIAMTX_URL

# Build da aplicação
RUN npm run build

# Stage 2: Production
# nginx-unprivileged: roda como usuario 'nginx' (uid 101) e escuta em 8080.
FROM nginxinc/nginx-unprivileged:alpine AS production

# Copiar configuração do nginx
COPY --chown=nginx:nginx docker/nginx.conf /etc/nginx/conf.d/default.conf

# Copiar arquivos buildados
COPY --chown=nginx:nginx --from=builder /app/dist /usr/share/nginx/html

# Copiar modelos de ML (se existirem)
# COPY --from=builder /app/public/models /usr/share/nginx/html/models

# Expor porta
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:8080/ || exit 1

# Sem root: a imagem ja define USER nginx.
CMD ["nginx", "-g", "daemon off;"]
