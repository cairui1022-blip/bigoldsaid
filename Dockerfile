# syntax=docker/dockerfile:1

# ---- Build stage: install deps with bun (respects bun.lock) and build the SPA ----
FROM node:22-slim AS build
WORKDIR /app
# Node 22 is present for `vite build`; bun is added only to honor the existing bun.lock.
RUN npm install -g bun@1.4.5
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

# ---- Runtime stage: Node 22 runs server.ts via native TypeScript type stripping ----
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
# Only production runtime files are needed: server.ts + src + static dist + firebase config.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/server.ts ./server.ts
COPY --from=build /app/src ./src
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/firebase-applet-config.json ./firebase-applet-config.json
EXPOSE 3000
CMD ["node", "server.ts"]
