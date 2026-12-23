# ===================== base =====================
# Imagem base parametrizada. O default e o cache do Harbor, usado pelo pipeline
# do GitLab (que builda sem --target); o ambiente de desenvolvimento local
# sobrescreve com a imagem publica equivalente, porque harbor.sisp.gov.br so
# responde dentro da rede do governo:
#   docker build --build-arg NODE_IMAGE=node:26-alpine ...
ARG NODE_IMAGE=harbor.sisp.gov.br/docker-registry-cache/node:26-alpine
FROM ${NODE_IMAGE} AS base

WORKDIR /app
ENV NODE_ENV=production

# Runtime tools used by healthcheck and pre-sync data restore jobs.
RUN apk upgrade --no-cache \
  && apk add --no-cache curl postgresql-client libc6-compat


# ===================== build-base ===============
FROM base AS build-base

# Native build toolchain kept out of the final runtime image.
RUN apk add --no-cache python3 make g++


# ===================== dev ======================
# Estagio usado apenas pelo ambiente local (docker-compose.yml). O pipeline
# builda sem --target, e "prod" nao depende deste estagio, entao o BuildKit nem
# chega a avaliar o que esta aqui.
FROM build-base AS dev

ENV NODE_ENV=development

COPY package*.json ./

# --include=dev porque o container roda com NODE_ENV=dev (ver docker-compose.yml)
# e as devDependencies (@nestjs/cli, typescript) sao necessarias para o watch.
# A impressao digital do lock fica DENTRO de node_modules: como node_modules e um
# volume nomeado, dev/migrate.sh compara esse arquivo com o package-lock.json
# montado e reinstala sozinho quando as dependencias mudam.
# O chown alinha /app ao usuario "node" (uid 1000) para que dist/ e node_modules
# gerados dentro do container nao apareçam como root no repositorio do host.
RUN npm ci --include=dev \
  && md5sum package-lock.json | cut -d' ' -f1 > /app/node_modules/.dev-lock-hash \
  && chown -R node:node /app

USER node

EXPOSE 8080

CMD ["npm", "run", "start:dev"]


# ===================== deps =====================
FROM build-base AS deps

COPY package*.json ./
# O estagio herda NODE_ENV=production da base: sem --include=dev o npm ci
# omite as devDependencies (@nestjs/cli, typescript) e o "nest build" falha
# ("sh: nest: not found"). As devDependencies ficam so neste estagio de build.
RUN npm ci --include=dev


# ===================== build ====================
FROM build-base AS build

ENV NODE_ENV=production

COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY . .

RUN npm run build


# ===================== prod-deps ================
FROM build-base AS prod-deps

ENV NODE_ENV=production

COPY package*.json ./

RUN npm ci --omit=dev


# ===================== migrate ==================
# Utilizado apenas quando o build especificar:
# docker build --target migrate ...
FROM base AS migrate

WORKDIR /app
ENV NODE_ENV=production

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/dist ./dist

RUN rm -rf \
  /usr/local/lib/node_modules/npm \
  /usr/local/bin/npm \
  /usr/local/bin/npx \
  /usr/local/bin/corepack \
  && find /app/node_modules -type f -name 'Dockerfile*' -delete \
  && chown -R node:node /app

USER node

CMD ["node", "./node_modules/typeorm/cli.js", "migration:run", "-d", "dist/typeorm.datasource.js"]


# ===================== prod =====================
# IMPORTANTE:
# Este é o ULTIMO estágio do Dockerfile.
# Como o pipeline faz "docker buildx build" sem --target,
# esta será a imagem gerada por padrão.
FROM base AS prod

WORKDIR /app
ENV NODE_ENV=production

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/dist ./dist

RUN rm -rf \
  /usr/local/lib/node_modules/npm \
  /usr/local/bin/npm \
  /usr/local/bin/npx \
  /usr/local/bin/corepack \
  && find /app/node_modules -type f -name 'Dockerfile*' -delete \
  && chown -R node:node /app

USER node

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD curl --fail http://127.0.0.1:8080/api/health || exit 1

CMD ["node", "dist/main.js"]
