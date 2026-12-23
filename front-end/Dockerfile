# syntax=docker/dockerfile:1.7

# ===================== base =====================
FROM node:26-bookworm-slim AS base
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NPM_CONFIG_AUDIT=false
ENV NPM_CONFIG_FUND=false
ENV NPM_CONFIG_PROGRESS=false

# ===================== dev ======================
# Uso: target=dev  -> hot-reload com volumes + npm run dev
FROM base AS dev
ENV NODE_ENV=development
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=peer --ignore-scripts

EXPOSE 3000
# Em dev, o código vem via bind mount; este CMD serve fora do compose também
CMD ["npm", "run", "dev"]

# ===================== build ====================
# Transpila o Next.js (gera /out)
FROM base AS build
WORKDIR /app
ENV NODE_ENV=development
# Relativo por padrao: a mesma imagem serve qualquer ambiente (ingress roteia /api). O build-arg continua
# podendo sobrescrever quando a API estiver em outro host.
ARG NEXT_PUBLIC_API_URL=/api/
ENV NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL}

COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=peer --ignore-scripts
COPY . .

# Allow Node to use up to 6GB of heap for V8 during build
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=4096"
RUN npm run build

# ===================== prod =====================
# Runner estático para Next export (gera /out)
FROM nginx:1.30-alpine AS prod
# Sem root no container (gate DS-0002/Trivy). A imagem oficial ja traz o usuario
# nginx (uid 101); como processo comum, o master so precisa escrever o pid e os
# temporarios de cache: o pid vai para /tmp e /var/cache/nginx muda de dono. A
# porta ja e 8080 (>1024), entao nao precisa de capability extra. O default.conf
# fica de root (so leitura): o script de IPv6 do entrypoint ja nao mexia nele.
RUN apk upgrade --no-cache \
 && sed -i 's|^pid .*|pid /tmp/nginx.pid;|' /etc/nginx/nginx.conf \
 && chown -R 101:101 /var/cache/nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
USER 101
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
