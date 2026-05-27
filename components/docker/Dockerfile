# Build context: Murmuration repository root (see docker-compose.yml)

FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app

RUN apk add --no-cache wget \
  && mkdir -p /data/workspace /data/logs

COPY --from=builder /app/dist-server ./dist-server
COPY --from=builder /app/dist-ui ./dist-ui
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8787
ENV UI_DIST_DIR=/app/dist-ui
ENV DATA_DIR=/data
ENV DB_PATH=/data/murmuration.sqlite
ENV LOGS_DIR=/data/logs

EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=10s --retries=3 --start-period=15s \
  CMD wget -qO- http://127.0.0.1:8787/api/health || exit 1

CMD ["node", "dist-server/index.js"]
