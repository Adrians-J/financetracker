# 1. posms: atkarību uzstādīšana.
# Būvēšanas rīki (python3, make, g++) ir tikai šeit, lai better-sqlite3 varētu piekompilēties,
# ja gatavs binārais fails nav pieejams. Gala attēlā to nebūs.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev

# 2. posms: gala attēls (mazāks un drošāks)
FROM node:22-bookworm-slim
WORKDIR /app
ENV PORT=3000 \
    DB_PATH=/data/finance.db

# DejaVu fonts, lai PDF pārskatā būtu latviešu burti (Arial Linux konteinerā nav).
# /data glabā datubāzi, /app/backups rezerves kopijas.
RUN apt-get update \
    && apt-get install -y --no-install-recommends fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /data /app/backups \
    && chown node:node /data /app/backups

COPY --from=deps /app/node_modules ./node_modules
COPY --chown=node:node . .

# Lietotne nedarbojas kā root.
USER node
EXPOSE 3000
VOLUME ["/data"]

# Pārbauda, vai serveris atbild. Izmanto sākumlapu, jo /api izveidotu jaunu darba vietu.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://localhost:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
