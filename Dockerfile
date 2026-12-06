FROM node:24.19.0-bookworm-slim

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    DATABASE_PATH=/app/data/taskflow.sqlite

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-fund && mkdir -p /app/data && chown node:node /app/data
COPY database/ ./database/
COPY docs/openapi.yaml ./docs/openapi.yaml
COPY scripts/database.js ./scripts/database.js
COPY src/ ./src/

USER node
EXPOSE 3000
VOLUME ["/app/data"]
HEALTHCHECK --interval=20s --timeout=4s --start-period=5s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/health').then(r => { if (!r.ok) process.exitCode = 1 }).catch(() => { process.exitCode = 1 })"]
CMD ["node", "src/server.js"]
