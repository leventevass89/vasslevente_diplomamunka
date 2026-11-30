# --- 1. Build fázis ---
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npx tsc

# --- 2. Futtatási (production) fázis ---
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

# A server.ts a ../uploads mappát szolgálja ki (dist mellett, tehát /app/uploads)
RUN mkdir -p /app/uploads

EXPOSE 3000

CMD ["node", "dist/server.js"]