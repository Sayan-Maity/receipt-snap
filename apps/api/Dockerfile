# Build from monorepo root: docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/contracts/package.json ./packages/contracts/
COPY apps/api/package.json ./apps/api/
RUN npm install --workspace=@receipt-snap/contracts --workspace=@receipt-snap/api --include-workspace-root
COPY packages/contracts ./packages/contracts
COPY apps/api ./apps/api
RUN npm run build --workspace=@receipt-snap/contracts --workspace=@receipt-snap/api

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/contracts/package.json ./packages/contracts/
COPY --from=builder /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/drizzle ./apps/api/drizzle
EXPOSE 4000
CMD ["node", "apps/api/dist/server.js"]
