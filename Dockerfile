# Base común: Node 24 con pnpm activado por corepack, en la versión fijada en package.json
FROM node:24-alpine AS base
WORKDIR /app
RUN corepack enable


# Compila el proyecto con todas las dependencias
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN pnpm build


# Instala solo las dependencias de producción, sin las de compilación ni pruebas
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --prod


# Imagen final: solo node_modules de producción y el código compilado
FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 3000
CMD ["node", "dist/main"]
